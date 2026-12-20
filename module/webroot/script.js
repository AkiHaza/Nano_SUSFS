import { exec, toast } from './assets/kernelsu.js'

const MODDIR = '/data/adb/modules/nano'
const PERSISTENT_DIR = '/data/adb/nano'
const configs = [
	{
		id: 'hide_sus_mnts_for_non_su_procs',
		action: (enabled) => setFeature(`susfs hide_sus_mnts_for_non_su_procs ${enabled ? 1 : 0}`),
	},
	{
		id: 'developer_options',
		action: (enabled) => setFeature(`settings put global development_settings_enabled ${enabled ? 1 : 0}`),
	},
	{
		id: 'usb_debugging',
		action: (enabled) => setFeature(`settings put global adb_enabled ${enabled ? 1 : 0}`),
	},
	{
		id: 'wireless_debugging',
		action: (enabled) => setFeature(`settings put global adb_wifi_enabled ${enabled ? 1 : 0}`),
	},
	{
		id: 'hide_oem_unlocking_toggle',
		action: (enabled) => setFeature(`resetprop -n ro.oem_unlock_supported ${enabled ? 0 : 1}`),
	},
	{
		id: 'disable_child_process_restrictions',
		action: (enabled) => {
			setFeature(`resetprop -n persist.sys.fflag.override.settings_enable_monitor_phantom_procs ${enabled ? false : true}`)
		},
	},
	{ id: 'pif_props' },
	{ id: 'rom_props' },
	{ id: 'nano_logs' },
	{ id: 'enable_log' },
	{ id: 'spoof_uname' },
	{ id: 'spoof_hosts' },
	{ id: 'hide_addon_d' },
	{ id: 'shrink_buffer_size' },
	{ id: 'custom_spoof_uname' },
	{ id: 'hide_suspicious_pty' },
	{ id: 'hide_custom_recovery' },
	{ id: 'hide_lineage_strings' },
	{ id: 'spoof_libstagefright' },
	{ id: 'hide_ksu_directories' },
	{ id: 'hide_vector_injection' },
	{ id: 'hide_third_party_apps' },
	{ id: 'hide_custom_rom_paths' },
	{ id: 'hide_custom_rom_paths_2' },
	{ id: 'hide_framework_res_apk' },
	{ id: 'enable_avc_log_spoofing' },
	{ id: 'spoof_cmdline_or_bootconfig' },
	{ id: 'hide_all_apps_with_uid_10000_and_above' },
	{ id: 'fix_data_local_tmp_inconsistencies' },
	{ id: 'spoof_system_properties' },

	{ id: 'paths_hiding__non_standard_sdcard' },
	{ id: 'paths_hiding__non_standard_sdcard_android' },
	{ id: 'paths_hiding__data_local_tmp' },
]

// Open URLs
document.querySelectorAll('a[href]').forEach((element) => {
	element.addEventListener('click', (event) => {
		event.preventDefault()
		exec(`cmd activity start -a android.intent.action.VIEW -d ${element.href}`)
	})
})

// Load Android Version
exec('resetprop ro.build.version.release && resetprop ro.build.version.sdk').then((result) => {
	const container = document.querySelector('#android-version .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}
	const [release, api] = result.stdout.trim().split(/\s+/)
	container.innerText = api ? `${release} · API ${api}` : release
})

// Load SUSFS Variant
exec('susfs show variant').then((result) => {
	const container = document.querySelector('#susfs-variant .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}
	container.innerText = result.stdout.trim()
})

// Load Kernel Version
exec("cat /proc/version | awk '{print $3}' && uname -r").then((result) => {
	const container = document.querySelector('#kernel-version .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}

	const [procVersion, uname] = result.stdout.trim().split('\n')
	container.innerText = uname && procVersion !== uname ? `Default: ${procVersion}\nCurrent: ${uname}` : procVersion
})

// Load Device Model Status
exec('resetprop ro.product.manufacturer && resetprop ro.product.model && resetprop ro.product.device').then((result) => {
	const container = document.querySelector('#device-model .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}

	const [manufacturer, model, code] = result.stdout.trim().split('\n')
	exec('resetprop ro.product.marketname').then((market) => {
		const name = (market.errno === 0 && market.stdout.trim()) || model || ''
		const includeBrand = manufacturer && !name.toLowerCase().startsWith(manufacturer.toLowerCase())
		container.innerText = includeBrand ? [manufacturer, name].join(' ').trim() : name
		document.getElementById('device-code').innerText = code || ''
	})
})

// Load Custom ROM Status
exec('[[ -n "$(find /system -iname "*lineage*")" ]] && echo "Yes" || echo "No"').then((result) => {
	const container = document.querySelector('#custom-rom .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}
	container.innerText = result.stdout.trim()
})

// Load ..5.u.S Status
exec('[[ -e /storage/emulated/0/..5.u.S ]] && echo "Abnormal" || echo "Normal"').then((result) => {
	const container = document.querySelector('#sus-status .card-row__sub')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}
	container.innerText = result.stdout.trim()
})

// Load enabled features
exec('susfs show enabled_features').then((result) => {
	const container = document.getElementById('kernel-features-container')
	const count = document.getElementById('feature-count')
	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		count.innerText = '—'
		return
	}

	const features = result.stdout.replaceAll('CONFIG_KSU_SUSFS_', '').trim().split('\n').filter(Boolean)
	count.innerText = features.length
	container.innerText = features.join('\n') || 'No features reported'
})

// Load Suspicious Mounts
exec(`cat /proc/1/mountinfo | grep -E "^2[0-9]{9,} .*$|KSU" | awk '{print $5}'`).then((result) => {
	const container = document.getElementById('suspicious_mounts')

	if (result.errno !== 0) {
		container.innerText = 'Failed to load'
		return
	}

	if (result.stdout.length > 0) {
		container.innerText = result.stdout
	} else {
		container.innerText = 'No mounts'
	}
})

// Keep boot messages first even when the second file loads faster.
Promise.all([exec(`cat ${PERSISTENT_DIR}/log.txt`), exec(`cat ${PERSISTENT_DIR}/logs.txt`)]).then((logs) => {
	const output = logs.map((log) => (log.errno === 0 ? log.stdout.trim() : 'Failed to load')).filter(Boolean)
	document.getElementById('logs').textContent = output.join('\n') || 'No logs yet'
})

// Load Nano version
exec(`grep "^version=" ${MODDIR}/module.prop | cut -d'=' -f2`).then((result) => {
	const element = document.getElementById('nano-version')
	element.innerText = result.errno === 0 ? result.stdout.trim() : 'unknown'
})

// Load SUSFS version
exec('susfs show version').then((result) => {
	const element = document.getElementById('susfs-version')
	element.innerText = result.errno === 0 ? result.stdout.trim() : 'unknown'
})

function updateConfig(config, value) {
	exec(`sed -i "s/^${config}=.*/${config}=${value}/" ${PERSISTENT_DIR}/config.sh`).then((result) => {
		if (result.errno !== 0) toast('Failed to update config')
	})
}

function updateStringConfig(config, value) {
	updateConfig(config, `'${value}'`)
}

// Apply settings that do not require a reboot.
function setFeature(cmd) {
	exec(cmd).then((result) => {
		toast(result.errno === 0 ? 'Reboot not required' : result.stderr)
	})
}

function renderConfig(text) {
	const configValues = Object.fromEntries(
		text
			.split('\n')
			.filter((line) => line.includes('='))
			.map((line) => {
				const [key, ...val] = line.split('=')
				return [
					key.trim(),
					val
						.join('=')
						.trim()
						.replace(/^['"](.*)['"]$/, '$1'),
				]
			}),
	)

	document.getElementById('custom_uname_release').value = configValues['config_custom_uname_kernel_release']
	document.getElementById('custom_uname_version').value = configValues['config_custom_uname_kernel_version']
	document.getElementById('vbh_text_field').value = configValues['config_spoof_verified_boot_hash']

	configs.forEach((config) => {
		const configId = `config_${config.id}`
		const element = document.getElementById(config.id)
		if (!element) return

		const value = configValues[configId]
		if (value !== undefined) {
			element.checked = parseInt(value) === 1
		}
	})
}

// Register controls once, even when the configuration is reset.
exec(`cat ${PERSISTENT_DIR}/config.sh`).then((result) => {
	if (result.errno !== 0) {
		toast('Failed to load')
		return
	}

	renderConfig(result.stdout)
	configs.forEach(({ id, action }) => {
		const element = document.getElementById(id)
		if (!element) return

		element.addEventListener('change', () => {
			updateConfig(`config_${id}`, Number(element.checked))
			if (action) action(element.checked)
		})
	})

	// Reset settings
	const dialog = document.getElementById('dialog')
	document.getElementById('reset_settings').addEventListener('click', () => {
		// Back and Escape keep the previous return value on native dialogs.
		dialog.returnValue = 'cancel'
		dialog.showModal()
	})
	dialog.addEventListener('close', () => {
		if (dialog.returnValue !== 'confirm') return

		exec(`cp -f ${MODDIR}/config.sh ${PERSISTENT_DIR} && cat ${PERSISTENT_DIR}/config.sh`).then((result) => {
			if (result.errno === 0) renderConfig(result.stdout)
			toast(result.errno === 0 ? 'Success' : result.stderr)
		})
	})
})

function bindUnameButtons() {
	const unameRelease = document.getElementById('custom_uname_release')
	const unameVersion = document.getElementById('custom_uname_version')

	const updateUname = (release, version) => {
		updateStringConfig('config_custom_uname_kernel_release', release)
		updateStringConfig('config_custom_uname_kernel_version', version)
		setFeature(`susfs set_uname "${release}" "${version}"`)
	}

	// Apply
	document.getElementById(`button_custom_uname_apply`).onclick = () => {
		if (unameRelease.value !== '' && unameVersion.value !== '') {
			updateUname(unameRelease.value, unameVersion.value)
		}
	}

	// Reset
	document.getElementById(`button_custom_uname_reset`).onclick = () => {
		updateUname('default', 'default')
		unameRelease.value = 'default'
		unameVersion.value = 'default'
	}
}

function bindBootHashButton() {
	const button = document.getElementById('vbh_button')
	const textField = document.getElementById('vbh_text_field')

	button.addEventListener('click', () => {
		updateStringConfig('config_spoof_verified_boot_hash', textField.value)

		exec(`resetprop -n ro.boot.vbmeta.digest ${textField.value}`).then((result) => {
			if (result.errno === 0) {
				toast('Reboot not required')
			} else {
				toast('Failed to update prop')
			}
		})
	})
}

function bindRuleEditor() {
	const mapField = document.getElementById('custom_sus_map_text_field')
	const pathField = document.getElementById('custom_sus_path_text_field')
	const loopField = document.getElementById('custom_sus_path_loop_text_field')
	const openRedirectField = document.getElementById('custom_open_redirect_text_field')
	const sus_path_uid_filter_field = document.getElementById('custom_sus_path_uid_filter_field')
	const applyButton = document.getElementById('unified_apply_button')
	const panels = [...document.querySelectorAll('.rule-panel')]

	// Load all contents
	exec(`cat ${PERSISTENT_DIR}/custom_sus_map.txt`).then((result) => {
		mapField.value = result.errno === 0 ? `${result.stdout}` : ''
	})
	exec(`cat ${PERSISTENT_DIR}/custom_sus_path.txt`).then((result) => {
		pathField.value = result.errno === 0 ? `${result.stdout}` : ''
	})
	exec(`cat ${PERSISTENT_DIR}/custom_sus_path_loop.txt`).then((result) => {
		loopField.value = result.errno === 0 ? `${result.stdout}` : ''
	})
	exec(`cat ${PERSISTENT_DIR}/custom_open_redirect.txt`).then((result) => {
		openRedirectField.value = result.errno === 0 ? `${result.stdout}` : ''
	})
	exec(`cat ${PERSISTENT_DIR}/custom_sus_path_uid_filter.txt`).then((result) => {
		sus_path_uid_filter_field.value = result.errno === 0 ? `${result.stdout}` : ''
	})

	applyButton.onclick = () => {
		const index = panels.findIndex((panel) => !panel.hidden)
		let file = ''
		let content = ''

		switch (index) {
			case 0:
				file = 'custom_sus_map.txt'
				content = mapField.value
				break
			case 1:
				file = 'custom_sus_path.txt'
				content = pathField.value
				break
			case 2:
				file = 'custom_sus_path_loop.txt'
				content = loopField.value
				break
			case 3:
				file = 'custom_open_redirect.txt'
				content = openRedirectField.value
				break
			case 4:
				file = 'custom_sus_path_uid_filter.txt'
				content = sus_path_uid_filter_field.value
				break
		}

		if (file) {
			if (file === 'custom_sus_path_uid_filter.txt') {
				content === '' ? (content = ' ') : (content = content.replaceAll('\n', ','))

				exec(`echo "${content}" > ${PERSISTENT_DIR}/${file}`).then((result) => {
					if (result.errno === 0) {
						exec(`susfs set_sus_path_uid_filter "${content}"`).then((result) => {
							toast(result.errno === 0 ? 'Saved and applied' : result.stderr)
						})
					}
				})
			} else if (content === '') {
				exec(`printf '' > ${PERSISTENT_DIR}/${file}`).then((result) => {
					toast(result.errno === 0 ? 'Success, reboot to apply' : result.stderr)
				})
			} else {
				content = content.replaceAll('/sdcard', '/storage/emulated/0')

				exec(`
cat <<'UNIQUE_EOF' > ${PERSISTENT_DIR}/${file}
${content}
UNIQUE_EOF
				`).then((result) => {
					toast(result.errno === 0 ? 'Success, reboot to apply' : result.stderr)
				})
			}
		}
	}
}

function bindTextFileEditor(id, filename = `${id}.txt`) {
	const field = document.getElementById(`${id}_text_field`)
	const button = document.getElementById(`${id}_apply_button`)
	const file = `${PERSISTENT_DIR}/${filename}`

	exec(`cat ${file}`).then((result) => {
		field.value = result.errno === 0 ? result.stdout : ''
	})

	button.onclick = () => {
		const content = field.value.replaceAll("'", "'\\''")
		exec(`printf '%s\\n' '${content}' > ${file}`).then((result) => {
			toast(result.errno === 0 ? 'Success, reboot to apply' : result.stderr)
		})
	}
}

function bindNavigation() {
	const primary = [...document.querySelectorAll('.tab-btn')]
	const buttons = [...document.querySelectorAll('.tab-btn, [role="tab"]')]
	const panelOf = (button) => document.getElementById(button.getAttribute('aria-controls'))

	function select(button) {
		const isPrimary = button.classList.contains('tab-btn')
		const group = button.parentElement
		for (const item of group.children) {
			const selected = item === button
			panelOf(item).hidden = !selected
			if (isPrimary) {
				item.setAttribute('aria-current', selected ? 'page' : 'false')
			} else {
				item.setAttribute('aria-selected', String(selected))
				item.tabIndex = selected ? 0 : -1
			}
		}
		if (!isPrimary && group.scrollWidth > group.clientWidth) {
			group.scrollLeft = button.offsetLeft - (group.clientWidth - button.offsetWidth) / 2
		}
	}

	function activate(button) {
		select(button)
		// Local rule changes must not reset the page scroll or navigation history.
		if (!button.dataset.tab) return
		const page = panelOf(button).closest('.tab-panel')
		const parent = primary.find((item) => panelOf(item) === page)
		if (parent !== button) select(parent)

		// Store the most specific page so previous single-level tabs still resolve.
		const selected = page.querySelector('[data-tab][aria-selected="true"]') || button
		try {
			sessionStorage.setItem('nano_tab', selected.dataset.tab)
		} catch {}
		window.scrollTo(0, 0)
	}

	for (const button of buttons) button.addEventListener('click', () => activate(button))
	for (const group of document.querySelectorAll('[role="tablist"]')) {
		const tabs = [...group.children]
		group.addEventListener('keydown', (event) => {
			const index = tabs.indexOf(event.target)
			const next = {
				ArrowLeft: tabs[(index + tabs.length - 1) % tabs.length],
				ArrowRight: tabs[(index + 1) % tabs.length],
				Home: tabs[0],
				End: tabs[tabs.length - 1],
			}[event.key]
			if (!next) return
			event.preventDefault()
			activate(next)
			next.focus({ preventScroll: true })
		})
	}

	try {
		const saved = sessionStorage.getItem('nano_tab')
		const button = buttons.find((item) => item.dataset.tab === saved)
		if (button) activate(button)
	} catch {}

	// Keep horizontal gestures inside editors, switches and local tab strips.
	let start
	document.addEventListener(
		'touchstart',
		(event) => {
			const control = event.target.closest('button, a, [role="switch"], .button-group, dialog, .field:focus-within')
			start = !control && event.touches.length === 1 ? event.touches[0] : null
		},
		{ passive: true },
	)
	document.addEventListener(
		'touchend',
		(event) => {
			if (!start) return
			const dx = event.changedTouches[0].clientX - start.clientX
			const dy = event.changedTouches[0].clientY - start.clientY
			start = null
			if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 2) return
			const editor = event.target.closest('.rule-editor')
			if (!editor && event.target.closest('.field')) return
			const current = editor ? editor.querySelector('[aria-selected="true"]') : primary.find((button) => !panelOf(button).hidden)
			const next = dx < 0 ? current.nextElementSibling : current.previousElementSibling
			if (current === document.activeElement) next?.focus({ preventScroll: true })
			next?.click()
		},
		{ passive: true },
	)
}

bindUnameButtons()
bindBootHashButton()
bindRuleEditor()
bindTextFileEditor('remove_sus_dir_sdcard_android_data_media_obb')
bindTextFileEditor('hide_non_standard_sdcard_paths_exceptions')
bindTextFileEditor('data_local_tmp_exceptions', 'hide_data_local_tmp_exceptions.txt')
bindNavigation()
document.querySelector('main').classList.remove('preload-hidden')
