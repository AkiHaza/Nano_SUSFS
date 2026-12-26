import { exec } from 'kernelsu'
import { files } from './settings.js'
import { t } from './i18n.js'

const dir = '/data/adb/nano'
const config = `${dir}/config.sh`
const previewPrefix = 'nano.preview.'
const release = 'custom_uname_kernel_release'
const version = 'custom_uname_kernel_version'
const hash = 'spoof_verified_boot_hash'

export function parseConfig(text) {
	const values = {}
	for (const line of text.split(/\r?\n/)) {
		const match = /^config_([a-z0-9_]+)=(.*)$/.exec(line.trim())
		if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2')
	}
	return values
}

function quote(value) {
	return "'" + value.replaceAll("'", "'\\''") + "'"
}

function localizedError(key, params = {}) {
	const error = new Error(t(key, params))
	error.i18n = { key, params }
	return error
}

export function deviceErrorMessage(error) {
	return error?.i18n ? t(error.i18n.key, error.i18n.params) : error?.message || t('common.unknown')
}

async function run(command) {
	const { errno, stdout, stderr } = await exec(command)
	if (errno !== 0) {
		const detail = stderr?.trim().slice(0, 200)
		throw localizedError('device.commandFailed', { errno, detail })
	}
	return stdout
}

export const preview = typeof globalThis.ksu === 'undefined'

export async function deviceInfo() {
	if (preview) {
		return {
			model: 'Google Pixel 9 Pro',
			code: 'caiman',
			android: 'Android 16',
			api: '36',
			kernel: '6.1.99-android14-11',
			original: '6.1.99-android14-11',
			susfs: 'v2.5.0',
			variant: 'GKI',
			features: [
				'SUS_PATH',
				'SUS_MOUNT',
				'AUTO_ADD_SUS_KSU_DEFAULT_MOUNT',
				'AUTO_ADD_SUS_BIND_MOUNT',
				'SUS_KSTAT',
				'SUS_MAP',
				'TRY_UMOUNT',
				'SPOOF_UNAME',
				'ENABLE_LOG',
				'SPOOF_CMDLINE_OR_BOOTCONFIG',
				'OPEN_REDIRECT',
				'SUS_SU',
			],
		}
	}
	const read = (command) =>
		run(command)
			.then((text) => text.trimEnd())
			.catch(() => '')
	const [props, kernel, original, susfs, variant, features] = await Promise.all([
		read(
			'getprop ro.product.manufacturer; getprop ro.product.model; getprop ro.product.marketname; getprop ro.product.device; getprop ro.build.version.release; getprop ro.build.version.sdk',
		),
		read('uname -r'),
		read("awk '{print $3}' /proc/version"),
		read('susfs show version'),
		read('susfs show variant'),
		run('susfs show enabled_features').catch(() => null),
	])
	const [brand, model, market, code, android, api] = props.split(/\r?\n/)
	const name = market || model || ''
	return {
		model: brand && !name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${name}`.trim() : name,
		code,
		android: android && `Android ${android}`,
		api,
		kernel: kernel || original,
		original,
		susfs,
		variant,
		features:
			features
				?.split(/\r?\n/)
				.map((s) => s.trim().replace(/^CONFIG_KSU_SUSFS_/, ''))
				.filter(Boolean) ?? null,
	}
}

function assignment(schema, key, value) {
	if (!Object.hasOwn(schema, key)) throw localizedError('device.unknownSetting')
	if (key === release || key === version) {
		if (!/^[a-zA-Z0-9_+. :()#@,\/-]{1,64}$/.test(value) || !value.trim()) throw localizedError('device.kernelFieldInvalid')
		return `'${value}'`
	}
	if (key === hash) {
		if (value && !/^(?:[\da-f]{64}|[\da-f]{128})$/i.test(value)) throw localizedError('device.hashInvalid')
		return `'${value}'`
	}
	if (value !== '0' && value !== '1') throw localizedError('device.switchInvalid')
	return value
}

async function feedback(command) {
	if (preview) return 'device.previewSaved'
	if (!command) return 'device.savedReboot'
	try {
		await run(command)
		return 'device.savedApplied'
	} catch {
		return 'device.savedApplyFailed'
	}
}

export function createConfig(defaultText) {
	const schema = parseConfig(defaultText)
	const read = async () => {
		const text = preview ? (localStorage.getItem(previewPrefix + 'config') ?? defaultText) : await run(`cat ${config}`)
		const values = parseConfig(text)
		if (Object.keys(schema).some((key) => !Object.hasOwn(values, key))) throw localizedError('device.configIncomplete')
		return values
	}
	async function save(changes) {
		const edits = Object.entries(changes).map(([key, value]) => [`config_${key}`, assignment(schema, key, value)])
		if (preview) {
			let text = localStorage.getItem(previewPrefix + 'config') ?? defaultText
			for (const [key, value] of edits) text = text.replace(new RegExp(`^${key}=.*$`, 'gm'), `${key}=${value}`)
			localStorage.setItem(previewPrefix + 'config', text)
		} else {
			const expressions = edits.map(([key, value]) => `-e ${quote(`s|^${key}=.*|${key}=${value}|`)}`)
			await run(`sed -i ${expressions.join(' ')} ${config}`)
		}
		if ('hide_sus_mnts_for_non_su_procs' in changes) return feedback(`susfs hide_sus_mnts_for_non_su_procs ${changes.hide_sus_mnts_for_non_su_procs}`)
		if ('hide_oem_unlocking_toggle' in changes) return feedback(`resetprop -n ro.oem_unlock_supported ${changes.hide_oem_unlocking_toggle === '1' ? 0 : 1}`)
		if (changes[release] && changes[version]) return feedback(`susfs set_uname ${quote(changes[release])} ${quote(changes[version])}`)
		if (changes[hash]) return feedback(`resetprop -n ro.boot.vbmeta.digest ${quote(changes[hash])}`)
		return feedback()
	}
	async function reset() {
		if (preview) localStorage.removeItem(previewPrefix + 'config')
		else await run(`cp -f /data/adb/modules/nano/config.sh ${config}`)
		return read()
	}
	return { schema, read, save, reset }
}

function rulePath(id) {
	if (!Object.hasOwn(files, id)) throw localizedError('device.unknownRule')
	return `${dir}/${files[id]}`
}

export async function readRule(id) {
	const path = rulePath(id)
	const text = preview ? (localStorage.getItem(previewPrefix + id) ?? '') : await run(`cat ${path}`)
	return id === 'uid' ? text.trim().split(',').join('\n') : text.replace(/\r?\n$/, '')
}

export async function saveRule(id, input) {
	const path = rulePath(id)
	let text = input.replace(/\r\n?/g, '\n').replace(/\n+$/, '')
	if (id === 'uid') {
		const packages = text
			.split(/[,\n]/)
			.map((s) => s.trim())
			.filter(Boolean)
		if (packages.some((name) => !/^[\w.]+$/.test(name))) throw localizedError('device.packageInvalid')
		text = packages.join(',') || ' '
	} else if (!id.endsWith('Exceptions')) {
		text = text.replaceAll('/sdcard', '/storage/emulated/0')
	}
	if (text.includes('\0') || new TextEncoder().encode(quote(text)).length > 65536) throw localizedError('device.contentInvalid')
	if (preview) localStorage.setItem(previewPrefix + id, text)
	else await run(`printf '%s' ${quote(text ? text + '\n' : '')} > ${path}`)
	return feedback(id === 'uid' ? `susfs set_sus_path_uid_filter ${quote(text)}` : null)
}

export async function diagnostics(id) {
	if (preview) return { emptyKey: 'diagnostics.preview' }
	if (id === 'mounts') {
		const output = await run(`awk '$1 ~ /^2[0-9]{9,}$/ || /KSU/ {print $5}' /proc/1/mountinfo`)
		return { output: output.trim(), emptyKey: 'diagnostics.noMounts' }
	}
	const logs = await run(
		`nano_log_status=0; for f in ${dir}/log.txt ${dir}/logs.txt; do if [ -f "$f" ]; then tail -n 500 "$f" || { printf '\nUnable to read %s\n' "$f" >&2; nano_log_status=1; }; fi; done; [ "$nano_log_status" -eq 0 ]`,
	)
	return { output: logs.trim(), emptyKey: 'diagnostics.noLogs' }
}
