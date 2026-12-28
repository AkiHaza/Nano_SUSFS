import 'mdui/mdui.css'
import 'mdui/components/button-icon.js'
import 'mdui/components/button.js'
import 'mdui/components/card.js'
import 'mdui/components/dialog.js'
import 'mdui/components/divider.js'
import 'mdui/components/dropdown.js'
import 'mdui/components/list.js'
import 'mdui/components/list-item.js'
import 'mdui/components/menu.js'
import 'mdui/components/menu-item.js'
import 'mdui/components/navigation-bar.js'
import 'mdui/components/navigation-bar-item.js'
import 'mdui/components/radio.js'
import 'mdui/components/radio-group.js'
import 'mdui/components/select.js'
import 'mdui/components/snackbar.js'
import 'mdui/components/switch.js'
import 'mdui/components/text-field.js'
import 'mdui/components/top-app-bar.js'
import 'mdui/components/top-app-bar-title.js'
import './icons.js'
import './app.css'
import defaults from '../module/config.sh'
import { version } from '../update.json'
import { files, getCatalogue } from './settings.js'
import { createNavigation } from './navigation.js'
import { detectLocale, documentLanguage, getLocale, setLocale, t } from './i18n.js'
import { preview, createConfig, deviceErrorMessage, deviceInfo, diagnostics, readRule, saveRule } from './device.js'

const $ = (selector) => document.querySelector(selector)
const config = createConfig(defaults)
const dialog = $('#dialog')
const content = $('#content')
const confirm = $('#confirm')
const nav = $('#bottom')
const palette = globalThis.nanoPalette
const deviceRoute = 'device-info'
let categories
let groups
let values
let info
let busy = false
let category = 'general'
let page
let activeDialog
let activeDropdown
let noticeMessage
let loadError

function icon(name, slot = '') {
	return `<mdui-icon-${name} slot="${slot}" aria-hidden="true"></mdui-icon-${name}>`
}

function escapeHTML(value) {
	return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
}

function setLabel(element, text) {
	if (!element) return
	for (const node of [...element.childNodes]) {
		if (node.nodeType === Node.TEXT_NODE) node.remove()
	}
	const endIcon = element.querySelector(':scope > [slot="end-icon"]')
	element.insertBefore(document.createTextNode(text), endIcon || null)
}

function setShellText() {
	document.documentElement.lang = documentLanguage()
	$('#brand').setAttribute('aria-label', `Nano-SUSFS · ${t('devicePage.title')}`)
	$('#brand').title = t('devicePage.title')
	setLabel($('#preview'), t('shell.preview'))
	$('#preview').title = t('shell.preview')
	$('#search').setAttribute('aria-label', t('shell.search'))
	$('#search').setAttribute('title', t('shell.search'))
	$('#refresh').setAttribute('aria-label', t('shell.refresh'))
	$('#refresh').setAttribute('title', t('shell.refresh'))
	$('mdui-dropdown mdui-button-icon')?.setAttribute('aria-label', t('shell.theme'))
	$('mdui-dropdown mdui-button-icon')?.setAttribute('title', t('shell.theme'))
	for (const label of document.querySelectorAll('#themes [data-copy]')) label.textContent = t(label.dataset.copy)
	$('#palette-menu span').textContent = settingName('palette')
	renderDevice()
	$('nav').setAttribute('aria-label', t('shell.settingsCategories'))
	$('#about').setAttribute('aria-label', t('shell.about'))
	setLabel($('#about'), t('shell.about'))
	setLabel($('#retry'), t('shell.retry'))
	$('#bottom').setAttribute('aria-label', t('shell.settingsCategories'))
	if (dialog.open && activeDialog) updateDialogText()
	if ($('#notice').open && noticeMessage) $('#notice').textContent = noticeMessage()
	if (loadError) $('#load-error span').textContent = t('notice.loadFailed', { detail: deviceErrorMessage(loadError) })
}

function applyLocale(locale) {
	setLocale(locale)
	const catalogue = getCatalogue(locale)
	categories = catalogue.categories
	groups = catalogue.groups
	const initial = !nav.children.length
	if (initial) {
		$('#categories').innerHTML = categories.map(({ id, icon: glyph }) => `<mdui-list-item rounded data-id="${id}">${icon(glyph, 'icon')}</mdui-list-item>`).join('')
		nav.innerHTML = categories.map(({ id, icon: glyph }) => `<mdui-navigation-bar-item value="${id}">${icon(glyph, 'icon')}</mdui-navigation-bar-item>`).join('')
	}
	for (const { id, title, label } of categories) {
		setLabel($(`#categories [data-id="${id}"]`), title)
		setLabel($(`#bottom [value="${id}"]`), label)
	}
	setShellText()
	if (initial) renderPage()
	else if (page !== deviceRoute) updateGroupLabels()
}

function settingName(key) {
	for (const categoryRows of Object.values(groups)) {
		for (const rows of Object.values(categoryRows)) {
			const row = rows.find(([rowKey]) => rowKey === key)
			if (row) return row[1]
		}
	}
	return key
}

function notify(message) {
	const notice = $('#notice')
	noticeMessage = typeof message === 'function' ? message : () => t(message)
	notice.textContent = noticeMessage()
	notice.open = true
}

function initTheme() {
	const root = document.documentElement
	const items = $('#themes').querySelectorAll('[data-theme]')
	function updateSelection() {
		items.forEach((item) => {
			item.querySelector('[slot=end-icon]')?.remove()
			if (root.classList.contains(`mdui-theme-${item.dataset.theme}`)) item.insertAdjacentHTML('beforeend', icon('check--rounded', 'end-icon'))
		})
	}
	$('#themes').addEventListener('click', (event) => {
		const item = event.target.closest('mdui-menu-item')
		if (!item) return
		event.currentTarget.closest('mdui-dropdown').open = false
		if (item.id === 'palette-menu') return showPalette()
		const mode = item.dataset.theme
		for (const { dataset } of items) root.classList.toggle(`mdui-theme-${dataset.theme}`, dataset.theme === mode)
		try {
			localStorage.setItem('nano.theme', mode)
		} catch {
			/* Use this session's selection. */
		}
		updateSelection()
	})
	updateSelection()
	document.addEventListener('nano-palette-change', () => {
		const summary = $('#palette [slot="description"]')
		if (summary) summary.textContent = paletteSummary()
		if (dialog.open && $('#palette-options')) updatePalette()
	})
}

function accentName(id) {
	return t(id === 'default' && palette.hasSystemColor ? 'palette.wallpaper' : `palette.${id}`)
}

function paletteSummary() {
	const { monet, accent, style, spec } = palette.preferences
	return monet ? `${accentName(accent)} · ${t(`palette.${style}`)} · ${palette.supports2025 ? spec : '2021'}` : t('palette.off')
}

function updatePalette() {
	const { monet, accent, style, spec } = palette.preferences
	const toggle = $('#monet')
	toggle.checked = monet
	toggle.setAttribute('aria-label', t('palette.monet'))
	let hint = palette.hasSystemColor ? 'auto' : preview ? 'preview' : 'fallback'
	if (accent !== 'default') hint = 'manual'
	$('#monet-hint').textContent = t(`palette.${monet ? hint : 'off'}`)
	$('#palette-options').hidden = !monet
	$('#accent-name').textContent = accentName(accent)
	$('#accent').value = accent
	for (const radio of content.querySelectorAll('mdui-radio')) {
		radio.title = accentName(radio.value)
		radio.setAttribute('aria-label', radio.title)
		radio.setAttribute('aria-checked', String(radio.value === accent))
	}
	$('#palette-style').value = style
	const field = $('#palette-spec')
	field.disabled = !palette.supports2025
	field.value = field.disabled ? '2021' : spec
	field.helper = field.disabled ? t('palette.only2021') : ''
}

function showPalette() {
	const swatches = palette.accents
		.map(
			({ id, seed, ink }) => `<mdui-radio role="radio" value="${id}" style="--swatch:${seed};--ink:${ink}">
		${id === 'default' ? icon('wallpaper--rounded', 'unchecked-icon') : '<span slot="unchecked-icon"></span>'}
		${icon('check--rounded', 'checked-icon')}
	</mdui-radio>`,
		)
		.join('')
	function select(name, choices) {
		const items = choices
			.map(
				(value) =>
					`<mdui-menu-item value="${value}">${icon('check--rounded', 'selected-icon')}${name === 'style' ? `<span data-copy="palette.${value}"></span>` : value}</mdui-menu-item>`,
			)
			.join('')
		return `<mdui-select id="palette-${name}" name="${name}" variant="outlined" data-copy-label="palette.${name}">${icon('arrow-drop-down--rounded', 'end-icon')}${items}</mdui-select>`
	}
	showDialog({
		title: () => settingName('palette'),
		markup: `<div class="monet-row">
			<div><strong data-copy="palette.monet"></strong><div class="muted" id="monet-hint"></div></div>
			<mdui-switch id="monet" checked-icon="" aria-describedby="monet-hint"></mdui-switch>
		</div>
		<div id="palette-options">
			<div class="accent-heading"><strong id="accent-label" data-copy="palette.accent"></strong><span id="accent-name" aria-live="polite"></span></div>
			<mdui-radio-group id="accent" role="radiogroup" aria-labelledby="accent-label"><div class="swatches">${swatches}</div></mdui-radio-group>
			${select('style', palette.styles)}
			${select('spec', palette.specs)}
		</div>`,
		updateContent: updatePalette,
	})
	$('#monet').addEventListener('change', (event) => palette.set({ monet: event.target.checked }))
	$('#accent').addEventListener('change', (event) => palette.set({ accent: event.target.value }))
	for (const field of content.querySelectorAll('mdui-select')) {
		field.addEventListener('change', () => {
			if (!field.disabled) palette.set({ [field.name]: field.value })
		})
	}
}

function updateDialogText() {
	const { title, action, updateContent, error } = activeDialog
	dialog.headline = typeof title === 'function' ? title() : t(title)
	setLabel($('#close'), t(action ? 'common.cancel' : 'common.close'))
	setLabel(confirm, action ? t(action) : '')
	for (const element of content.querySelectorAll('[data-copy]')) element.textContent = t(element.dataset.copy)
	for (const field of content.querySelectorAll('[data-copy-label]')) field.label = t(field.dataset.copyLabel)
	if (error) $('#error').textContent = deviceErrorMessage(error)
	updateContent?.()
}

function showDialog({ title, markup, action, onConfirm, updateContent }) {
	$('#notice').open = false
	const state = { title, action, updateContent }
	activeDialog = state
	content.innerHTML = markup
	$('#error').hidden = true
	confirm.hidden = !action
	confirm.classList.toggle('destructive', action === 'common.restoreDefaults')
	updateDialogText()
	confirm.onclick = async () => {
		if (!onConfirm || confirm.loading) return
		confirm.loading = true
		dialog.closeOnEsc = dialog.closeOnOverlayClick = false
		$('#close').disabled = true
		$('#error').hidden = true
		state.error = null
		try {
			const message = await onConfirm()
			dialog.open = false
			if (message) notify(message)
		} catch (error) {
			state.error = error
			$('#error').textContent = deviceErrorMessage(error)
			$('#error').hidden = false
			$('#error').scrollIntoView({ block: 'nearest' })
		} finally {
			confirm.loading = false
			dialog.closeOnEsc = dialog.closeOnOverlayClick = true
			$('#close').disabled = false
		}
	}
	dialog.open = true
}

$('#close').onclick = () => {
	dialog.open = false
}

function showAbout() {
	showDialog({
		title: 'about.title',
		markup: `<p><b></b></p>
		<p data-copy="about.description"></p>
		${preview ? '<p class="hint" data-copy="about.preview"></p>' : ''}
		<p class="muted">AkiHaza · rrr333nnn333 · simonpunk · KOWX712<br>GNU AGPL v3.0</p>`,
		updateContent: () => {
			content.querySelector('b').textContent = t('about.module', { version })
		},
	})
}

function deviceRow(label, value, glyph) {
	return `<mdui-list-item nonclickable headline="${escapeHTML(t(label))}">
		${icon(glyph, 'icon')}
		<span slot="description">${escapeHTML(value || t('common.unknown'))}</span>
	</mdui-list-item>`
}

function renderDevice() {
	$('#device-title').textContent = t('devicePage.title')
	$('#device-back').setAttribute('aria-label', t('devicePage.back'))
	$('#device-back').title = t('devicePage.back')
	$('#device-loading').textContent = t('devicePage.loading')
	$('#device-details-title').textContent = t('devicePage.details')
	$('#device-loading').hidden = info !== undefined
	$('.device-cards').hidden = info === undefined
	if (info === undefined) return

	const android = [info?.android, info?.api && `API ${info.api}`].filter(Boolean).join(' · ')
	const running = Boolean(info?.susfs)
	const features = info?.features
	$('#device-details').innerHTML = [
		deviceRow('devicePage.model', info?.model, 'phone-android--rounded'),
		info?.code && deviceRow('devicePage.code', info.code, 'info--outlined'),
		deviceRow('devicePage.android', android, 'android--rounded'),
		deviceRow('devicePage.kernel', info?.kernel, 'memory--rounded'),
		info?.original && deviceRow('devicePage.originalKernel', info.original, 'memory--rounded'),
	]
		.filter(Boolean)
		.join('')
	$('#device-susfs').innerHTML = [
		deviceRow('devicePage.status', t(running ? 'devicePage.running' : 'devicePage.notDetected'), running ? 'check-circle--rounded' : 'info--outlined'),
		deviceRow('devicePage.version', info?.susfs, 'info--outlined'),
		deviceRow('devicePage.variant', info?.variant, 'extension--outlined'),
	].join('')
	$('#device-features-title').textContent = features ? t('devicePage.featuresCount', { count: features.length }) : t('devicePage.features')
	$('#device-features').innerHTML = (features ?? []).map((feature) => `<mdui-list-item nonclickable>${escapeHTML(feature)}</mdui-list-item>`).join('')
	$('#device-features-empty').hidden = Boolean(features?.length)
	$('#device-features-empty').textContent = t(features ? 'devicePage.noFeatures' : 'devicePage.featuresUnavailable')
}

function showSearch() {
	showDialog({
		title: 'search.title',
		markup: `<mdui-text-field id="query" data-copy-label="search.label" variant="outlined">${icon('search--rounded', 'icon')}</mdui-text-field><mdui-list id="results"></mdui-list>`,
		updateContent: filter,
	})
	const field = $('#query')
	const results = $('#results')
	function filter() {
		const query = $('#query').value.trim().toLowerCase()
		const entries = categories.flatMap(({ id, title }) =>
			Object.values(groups[id])
				.flat()
				.map(([key, name, desc, glyph]) => ({ id, title, key, name, desc, glyph })),
		)
		$('#results').innerHTML =
			entries
				.filter(({ title, key, name, desc }) => `${title} ${key} ${name} ${desc}`.toLowerCase().includes(query))
				.map(
					({ id, title, key, name, glyph }) =>
						`<mdui-list-item data-to="${id}" data-key="${key}">${icon(glyph, 'icon')}${escapeHTML(name)}<span slot="description">${escapeHTML(title)}</span></mdui-list-item>`,
				)
				.join('') || `<p>${escapeHTML(t('search.empty'))}</p>`
	}
	field.addEventListener('input', filter)
	results.onclick = (event) => {
		const target = event.target.closest('[data-to]')
		if (!target) return
		dialog.addEventListener(
			'closed',
			() => {
				if (target.dataset.key === 'kernelInfo') return navigate(deviceRoute)
				navigate(target.dataset.to)
				const row = document.getElementById(target.dataset.key)
				row?.scrollIntoView({ block: 'center' })
				row?.classList.add('found')
			},
			{ once: true },
		)
		dialog.open = false
	}
	dialog.addEventListener('opened', () => field.focus(), { once: true })
}

async function saveConfig(changes) {
	const message = await config.save(changes)
	Object.assign(values, changes)
	return message
}

function editIdentity(key) {
	const title = () => settingName(key)
	if (key === 'hash') {
		showDialog({
			title,
			markup:
				'<mdui-text-field id="digest" data-copy-label="identity.hashLabel" variant="outlined" rows="3" maxlength="128"></mdui-text-field><p data-copy="identity.hashHint"></p>',
			action: 'common.save',
			onConfirm: () => saveConfig({ spoof_verified_boot_hash: $('#digest').value.trim() }),
		})
		$('#digest').value = values.spoof_verified_boot_hash
		return
	}
	showDialog({
		title,
		markup: `<mdui-text-field id="release" data-copy-label="identity.releaseLabel" variant="outlined" maxlength="64"></mdui-text-field>
		<mdui-text-field id="build" data-copy-label="identity.versionLabel" variant="outlined" maxlength="64"></mdui-text-field>
		<mdui-button id="restore" variant="text" data-copy="identity.fillDefaults"></mdui-button><p data-copy="identity.unameHint"></p>`,
		action: 'common.save',
		onConfirm: () => saveConfig({ custom_uname_kernel_release: $('#release').value.trim(), custom_uname_kernel_version: $('#build').value.trim() }),
	})
	$('#release').value = values.custom_uname_kernel_release
	$('#build').value = values.custom_uname_kernel_version
	$('#restore').onclick = () => {
		$('#release').value = $('#build').value = 'default'
	}
}

async function openItem(key) {
	if (key === 'palette') return showPalette()
	if (key === 'aboutModule') return showAbout()
	if (key === 'hash' || key === 'uname') return editIdentity(key)
	if (key === 'reset') {
		showDialog({
			title: 'reset.title',
			markup: '<p data-copy="reset.hint"></p>',
			action: 'common.restoreDefaults',
			onConfirm: async () => {
				values = await config.reset()
				loadError = null
				$('#load-error').hidden = true
				renderGroups()
				return preview ? 'reset.previewDone' : 'reset.done'
			},
		})
		return
	}
	const title = () => settingName(key)
	if (Object.hasOwn(files, key)) {
		let hint = 'rules.pathHint'
		if (key === 'uid') hint = 'rules.uidHint'
		if (key === 'redirect') hint = 'rules.redirectHint'
		if (key.endsWith('Exceptions')) hint = 'rules.exceptionsHint'
		const text = await readRule(key)
		showDialog({
			title,
			markup: `<mdui-text-field id="editor" rows="8" variant="outlined" label="${escapeHTML(files[key])}"></mdui-text-field><p data-copy="${hint}"></p>`,
			action: 'common.save',
			onConfirm: () => saveRule(key, $('#editor').value),
		})
		$('#editor').value = text
		return
	}
	const { output, emptyKey } = await diagnostics(key)
	showDialog({
		title,
		markup: '<pre></pre>',
		updateContent: () => {
			content.querySelector('pre').textContent = output || t(emptyKey)
		},
	})
}

function renderRow([key, name, description, glyph, color = 'teal']) {
	const toggle = key in config.schema
	const end = toggle
		? `<mdui-switch aria-label="${escapeHTML(name)}" slot="end-icon" checked-icon="" ${values?.[key] === '1' ? 'checked' : ''}></mdui-switch>`
		: icon('chevron-right--rounded', 'end-icon')
	return `<mdui-list-item id="${key}" headline="${escapeHTML(name)}" class="setting ${color}" ${toggle ? 'nonclickable' : ''}>
		<span class="symbol" slot="icon">${icon(glyph)}</span>
		<span slot="description">${escapeHTML(key === 'palette' ? paletteSummary() : description)}</span>
		${end}
	</mdui-list-item>`
}

function renderGroups() {
	$('#groups').innerHTML = Object.entries(groups[category])
		.map(([title, rows]) => `<mdui-card variant="filled"><h2>${escapeHTML(title)}</h2><mdui-list>${rows.map(renderRow).join('')}</mdui-list></mdui-card>`)
		.join('')
	setBusy(busy)
}

function updateGroupLabels() {
	const headings = document.querySelectorAll('#groups h2')
	Object.entries(groups[category]).forEach(([title, rows], index) => {
		headings[index].textContent = title
		for (const [key, name, description] of rows) {
			const row = document.getElementById(key)
			row.headline = name
			row.querySelector('[slot="description"]').textContent = key === 'palette' ? paletteSummary() : description
			row.querySelector('mdui-switch')?.setAttribute('aria-label', name)
		}
	})
}

function setBusy(state) {
	busy = state
	$('#refresh').disabled = state
	$('#retry').disabled = state
	for (const row of document.querySelectorAll('.setting')) {
		const control = row.querySelector('mdui-switch')
		if (control) control.disabled = state || !values
		else if (row.id !== 'kernelInfo') row.disabled = state || (!values && ['hash', 'uname'].includes(row.id))
	}
}

async function toggleSetting(key, enabled) {
	if (enabled && (key === 'hide_custom_rom_paths' || key === 'hide_framework_res_apk')) {
		const control = $(`#${key} mdui-switch`)
		control.checked = false
		showDialog({
			title: () => t('risk.title', { name: settingName(key) }),
			markup: '<p data-copy="risk.hint"></p>',
			action: 'common.confirmEnable',
			onConfirm: async () => {
				const message = await saveConfig({ [key]: '1' })
				const currentControl = $(`#${key} mdui-switch`)
				if (currentControl) currentControl.checked = true
				return message
			},
		})
		return
	}
	setBusy(true)
	try {
		notify(await saveConfig({ [key]: enabled ? '1' : '0' }))
	} catch (error) {
		notify(() => t('notice.saveFailed', { detail: deviceErrorMessage(error) }))
	} finally {
		const control = $(`#${key} mdui-switch`)
		if (control) control.checked = values[key] === '1'
		setBusy(false)
	}
}

$('#groups').addEventListener('click', async (event) => {
	const row = event.target.closest('.setting')
	if (!row || event.target.closest('mdui-switch')) return
	if (row.id === 'kernelInfo') return navigate(deviceRoute)
	if (busy) return
	const control = row.querySelector('mdui-switch')
	if (control) {
		if (!control.disabled) {
			control.checked = !control.checked
			toggleSetting(row.id, control.checked)
		}
		return
	}
	if (row.disabled) return
	setBusy(true)
	try {
		await openItem(row.id)
	} catch (error) {
		notify(() => t('notice.readFailed', { detail: deviceErrorMessage(error) }))
	} finally {
		setBusy(false)
	}
})

$('#groups').addEventListener('change', (event) => {
	if (event.target.matches('mdui-switch') && !busy) toggleSetting(event.target.closest('.setting').id, event.target.checked)
})

function updateNavigation() {
	nav.value = page === deviceRoute ? undefined : category
	for (const item of $('#categories').children) {
		item.active = item.dataset.id === page
		item.setAttribute('aria-current', item.active ? 'page' : 'false')
	}
	for (const item of nav.children) item.setAttribute('aria-current', item.value === page ? 'page' : 'false')
}

function renderPage() {
	const route = location.hash.slice(1)
	const next = route === deviceRoute || categories.some(({ id }) => id === route) ? route : 'general'
	if (page === next) return
	const wasDevice = page === deviceRoute
	const device = next === deviceRoute
	page = next
	if (!device) category = page
	$('#settings').hidden = device
	$('#device-page').hidden = !device
	updateNavigation()
	if (!device) renderGroups()
	window.scrollTo(0, 0)
	if (device) $('#device-title').focus({ preventScroll: true })
	else if (wasDevice && (document.activeElement === document.body || $('#device-page').contains(document.activeElement))) {
		$('#brand').focus({ preventScroll: true })
	}
}

const navigation = createNavigation({
	history,
	renderPage,
	getLayers: () => [dialog, activeDropdown].filter((layer) => layer?.isConnected && layer.open),
	isLocked: () => confirm.loading,
})

function syncLayers(event) {
	// The dropdown inside mdui-select is retargeted to the select outside its shadow root.
	const layer = event.composedPath()[0]
	if (layer.localName === 'mdui-dropdown') {
		if (layer.open) activeDropdown = layer
		else if (activeDropdown === layer) activeDropdown = null
	} else if (layer !== dialog) return
	dialog.closeOnEsc = !confirm.loading && !(dialog.open && activeDropdown?.open)
	navigation.sync()
}

function navigate(id) {
	if (activeDropdown) activeDropdown.open = false
	if (page !== id) navigation.navigate(id, id === deviceRoute)
}

async function load(refresh = false) {
	if (busy) return
	setBusy(true)
	const [result, settings] = await Promise.allSettled([deviceInfo(), config.read()])
	info = result.status === 'fulfilled' ? result.value : null
	values = settings.status === 'fulfilled' ? settings.value : null
	renderDevice()
	$('#load-error').hidden = !!values
	loadError = values ? null : settings.reason
	if (loadError) $('#load-error span').textContent = t('notice.loadFailed', { detail: deviceErrorMessage(loadError) })
	if (page !== deviceRoute) renderGroups()
	setBusy(false)
	if (refresh && values) notify('notice.refreshed')
}

function changeLocale() {
	const locale = detectLocale()
	if (!categories || locale !== getLocale()) applyLocale(locale)
}

initTheme()
$('#preview').hidden = !preview
$('#preview').onclick = $('#about').onclick = showAbout
$('#brand').onclick = () => navigate(deviceRoute)
$('#device-back').onclick = () => {
	if (history.state?.fromSettings) history.back()
	else {
		history.replaceState(null, '', `#${category}`)
		renderPage()
	}
}
$('#search').onclick = showSearch
$('#retry').onclick = $('#refresh').onclick = () => load(true)
$('#categories').onclick = (event) => {
	const item = event.target.closest('[data-id]')
	if (item) navigate(item.dataset.id)
}
nav.addEventListener('click', (event) => {
	const item = event.target.closest('mdui-navigation-bar-item')
	if (item) navigate(item.value)
})
dialog.addEventListener('closed', (event) => {
	if (event.target === dialog && !dialog.open) activeDialog = null
})
document.addEventListener('open', syncLayers)
document.addEventListener('close', syncLayers)
window.addEventListener('popstate', navigation.pop)
window.addEventListener('languagechange', changeLocale)
window.addEventListener('hashchange', renderPage)
window.addEventListener('focus', changeLocale)
document.addEventListener('visibilitychange', () => {
	if (!document.hidden) changeLocale()
})
changeLocale()
navigation.sync()
load()
