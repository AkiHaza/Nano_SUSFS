import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getCatalogue } from './settings.js'
import { detectLocale, documentLanguage, localeFromTag, setLocale, translate } from './i18n.js'
import { createConfig, deviceErrorMessage, parseConfig, preview, readRule, saveRule } from './device.js'

const defaults = readFileSync('module/config.sh', 'utf8')
const schema = parseConfig(defaults)

function withLocalStorage(run) {
	const data = new Map()
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
	Object.defineProperty(globalThis, 'localStorage', {
		configurable: true,
		value: {
			getItem: (key) => data.get(key),
			setItem: (key, value) => data.set(key, value),
			removeItem: (key) => data.delete(key),
		},
	})
	return Promise.resolve(run()).finally(() => {
		if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
		else delete globalThis.localStorage
	})
}

test('locale modes use the first browser preference and map Chinese variants to simplified Chinese', () => {
	assert.equal(localeFromTag('zh'), 'zh')
	assert.equal(localeFromTag('zh-CN'), 'zh')
	assert.equal(localeFromTag('zh-TW'), 'zh')
	assert.equal(localeFromTag('zh-HK'), 'zh')
	assert.equal(localeFromTag('zh-Hant'), 'zh')
	assert.equal(localeFromTag('zh_HK'), 'zh')
	assert.equal(localeFromTag('en-US'), 'en')
	assert.equal(detectLocale({ languages: ['zh-TW'], language: 'en-US' }), 'zh')
	assert.equal(detectLocale({ languages: ['fr', 'zh'], language: 'zh-CN' }), 'en')
	assert.equal(detectLocale({ languages: [], language: 'zh-TW' }), 'zh')
	assert.equal(detectLocale({ language: 'en-US' }), 'en')
	assert.equal(detectLocale({ languages: ['???', 'zh'], language: 'zh-CN' }), 'en')
	assert.equal(detectLocale({ languages: [undefined, 'en-US'], language: 'zh-HK' }), 'zh')
	assert.equal(detectLocale({ languages: null, language: null }), 'en')
	assert.equal(detectLocale(null), 'en')
	assert.equal(documentLanguage('zh'), 'zh-CN')
	assert.equal(documentLanguage('en'), 'en')
})

test('the translated catalogue covers every category, section, setting, and destructive action', () => {
	const english = getCatalogue('en')
	const chinese = getCatalogue('zh')
	assert.equal(english.categories.length, chinese.categories.length)
	assert.deepEqual(
		english.categories.map(({ id }) => id),
		chinese.categories.map(({ id }) => id),
	)
	for (const category of english.categories) {
		const englishRows = Object.values(english.groups[category.id]).flat()
		const chineseRows = Object.values(chinese.groups[category.id]).flat()
		assert.equal(englishRows.length, chineseRows.length, category.id)
		for (const [key] of englishRows)
			assert.ok(
				chineseRows.some(([rowKey]) => rowKey === key),
				key,
			)
	}
	assert.equal(getCatalogue('en').groups.tools.Configuration[0][1], 'Restore default settings')
	assert.equal(getCatalogue('zh').groups.tools.配置管理[0][1], '恢复默认设置')
	assert.equal(getCatalogue('en').groups.tools['Device and module'][0][1], 'Device information')
	assert.equal(getCatalogue('zh').groups.tools.设备与模块[0][1], '设备信息')
	assert.equal(translate('en', 'common.restoreDefaults'), 'Restore defaults')
	assert.equal(translate('zh', 'common.restoreDefaults'), '恢复默认')
	assert.equal(translate('en', 'risk.title', { name: 'Hide custom ROM paths' }), 'Enable “Hide custom ROM paths”?')
	assert.equal(translate('zh', 'risk.title', { name: '隐藏自定义 ROM 路径' }), '开启“隐藏自定义 ROM 路径”？')
})

test('settings and rule editors remain reachable with the default schema', () => {
	const catalogue = getCatalogue('en')
	const rows = Object.values(catalogue.groups).flatMap((list) => Object.values(list).flat())
	const ids = rows.map(([key]) => key)
	assert.equal(new Set(ids).size, ids.length)
	const switches = Object.keys(schema).filter((key) => ['0', '1'].includes(schema[key]))
	for (const id of [...switches, 'map', 'path', 'loop', 'redirect', 'uid', 'tmpExceptions', 'sdExceptions', 'hash', 'uname']) {
		assert.ok(ids.includes(id), id)
	}
	assert.equal(schema.custom_uname_kernel_release, 'default')
	assert.equal(schema.spoof_verified_boot_hash, '')
	assert.equal(parseConfig("config_example='a=b'\r\n").example, 'a=b')
})

test('deprecated third-party app setting is absent from the default config and localized catalogues', () => {
	assert.equal(Object.hasOwn(schema, 'hide_third_party_apps'), false)
	assert.equal(schema.hide_all_apps_with_uid_10000_and_above, '0')
	for (const locale of ['en', 'zh']) {
		const catalogue = getCatalogue(locale)
		const rows = Object.values(catalogue.groups).flatMap((groups) => Object.values(groups).flat())
		assert.ok(!rows.some(([key]) => key === 'hide_third_party_apps'), locale)
	}
	assert.doesNotMatch(readFileSync('module/post-boot.sh', 'utf8'), /config_hide_third_party_apps/)
})

test('upgrades preserve unrelated settings and cannot re-enable the retired switch', async () => {
	await withLocalStorage(async () => {
		const legacy = defaults.replace('config_nano_logs=0', 'config_nano_logs=1') + '\nconfig_hide_third_party_apps=1\n'
		localStorage.setItem('nano.preview.config', legacy)
		const config = createConfig(defaults)
		const values = await config.read()
		assert.equal(values.nano_logs, '1')
		assert.equal(values.hide_all_apps_with_uid_10000_and_above, '0')
		await assert.rejects(config.save({ hide_third_party_apps: '1' }), (error) => error.i18n?.key === 'device.unknownSetting')
		await config.save({ enable_log: '1' })
		assert.equal(localStorage.getItem('nano.preview.config'), legacy.replace('config_enable_log=0', 'config_enable_log=1'))
	})
})

test('device configuration validation is localized and rejects unsafe input before writing', async () => {
	assert.equal(preview, true)
	await withLocalStorage(async () => {
		const config = createConfig(defaults)
		setLocale('en')
		let localized
		try {
			await config.save({ unexpected: '0' })
		} catch (error) {
			localized = error
		}
		assert.match(deviceErrorMessage(localized), /Unknown configuration item/)
		setLocale('zh')
		assert.match(deviceErrorMessage(localized), /未知的配置项/)
		setLocale('en')
		await assert.rejects(config.save({ nano_logs: '2' }), /Invalid switch value/)
		await assert.rejects(config.save({ custom_uname_kernel_version: "value'" }), /Kernel fields/)
		await assert.rejects(config.save({ custom_uname_kernel_release: 'one\ntwo' }), /Kernel fields/)
		await assert.rejects(config.save({ spoof_verified_boot_hash: 'abc' }), /hexadecimal/)
		await assert.rejects(saveRule('../config.sh', ''), /Unknown rule file/)
		await assert.rejects(saveRule('uid', 'bad package'), /valid application package/)
		setLocale('zh')
		await assert.rejects(config.save({ nano_logs: '2' }), /无效的开关值/)
		await assert.rejects(saveRule('uid', 'bad package'), /有效的应用包名/)
	})
})

test('preview edits persist independently and reset keeps rules and exceptions', async () => {
	await withLocalStorage(async () => {
		setLocale('en')
		const config = createConfig(defaults)
		await config.save({ nano_logs: '1', custom_uname_kernel_version: '#1 SMP PREEMPT', spoof_verified_boot_hash: 'a'.repeat(64) })
		assert.equal((await createConfig(defaults).read()).nano_logs, '1')
		await saveRule('path', "/sdcard/file's name\n")
		await saveRule('tmpExceptions', '*.keep')
		await saveRule('uid', 'one.app\ntwo.app')
		assert.deepEqual(await config.reset(), schema)
		assert.equal(await readRule('path'), "/storage/emulated/0/file's name")
		assert.equal(await readRule('tmpExceptions'), '*.keep')
		assert.equal(await readRule('uid'), 'one.app\ntwo.app')
	})
})

test('log diagnostics report read errors without exiting the manager shell', async (t) => {
	const commands = []
	const replies = [
		[1, '', 'tail failed'],
		[0, 'log entry\n', ''],
	]
	globalThis.window = {}
	globalThis.ksu = {
		exec(command, options, callback) {
			commands.push(command)
			window[callback](...replies.shift())
		},
	}
	t.after(() => {
		delete globalThis.ksu
		delete globalThis.window
	})
	const { diagnostics } = await import('./device.js?manager')
	await assert.rejects(diagnostics('logs'), /tail failed/)
	assert.equal((await diagnostics('logs')).output, 'log entry')
	for (const command of commands) assert.doesNotMatch(command, /\bexit\b/)
})

test('the offline entry places the text brand in an MDUI app bar and device information in a separate page', () => {
	const page = readFileSync('module/webroot/index.html', 'utf8')
	const css = readFileSync('webui/app.css', 'utf8')
	assert.match(page, /<title>Nano-SUSFS<\/title>/)
	assert.doesNotMatch(page + css, /valley\.svg/i)
	assert.match(page, /id="brand"[^>]*>Nano-SUSFS<\/button>/)
	assert.match(page, /<mdui-top-app-bar-title>/)
	assert.match(page, /<section id="device-page"[^>]+hidden/)
	assert.doesNotMatch(page + css, /class="hero"|\.hero\b/)
	assert.doesNotMatch(page, /id="version"/)
})
