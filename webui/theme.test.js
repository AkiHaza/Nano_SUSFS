import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { buildSync } from 'esbuild'
import { fileURLToPath } from 'node:url'

const sourceUrl = new URL('./theme.js', import.meta.url)
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const webroot = '../module/webroot/'
const output = buildSync({ entryPoints: [fileURLToPath(sourceUrl)], bundle: true, write: false, format: 'esm' }).outputFiles[0].contents
const theme = await import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`)
const utilitiesOutput = buildSync({
	stdin: { contents: "export * from '@material/material-color-utilities'", resolveDir: process.cwd() },
	bundle: true,
	write: false,
	format: 'esm',
}).outputFiles[0].contents
const { DynamicScheme, Hct, Variant, argbFromHex, blueFromArgb, greenFromArgb, redFromArgb } = await import(
	`data:text/javascript;base64,${Buffer.from(utilitiesOutput).toString('base64')}`
)

function schemeFor(seed, mode, style, spec) {
	const variant = {
		TonalSpot: Variant.TONAL_SPOT,
		Neutral: Variant.NEUTRAL,
		Vibrant: Variant.VIBRANT,
		Expressive: Variant.EXPRESSIVE,
		Rainbow: Variant.RAINBOW,
		FruitSalad: Variant.FRUIT_SALAD,
	}[style]
	return new DynamicScheme({ sourceColorHct: Hct.fromInt(argbFromHex(seed)), variant, isDark: mode === 'dark', contrastLevel: 0, platform: 'phone', specVersion: spec })
}

function rgb(argb) {
	return [redFromArgb(argb), greenFromArgb(argb), blueFromArgb(argb)].join(', ')
}

test('MCU 2025 generates every MDUI color role for Nano teal in light and dark', () => {
	const tokens = theme.createThemeTokens()
	const mduiCss = read(import.meta.resolve('mdui/mdui.css'))
	for (const mode of ['light', 'dark']) {
		const roles = [...mduiCss.matchAll(new RegExp(`(--mdui-color-[a-z-]+-${mode}):`, 'g'))].map(([, name]) => name)
		assert.ok(roles.length > 30, `missing MDUI ${mode} roles`)
		for (const name of roles) assert.match(tokens[name], /^\d{1,3}, \d{1,3}, \d{1,3}$/, name)
		const scheme = schemeFor(theme.NANO_SEED, mode, 'TonalSpot', '2025')
		for (const [name, argb] of Object.entries({
			primary: scheme.primary,
			surface: scheme.surface,
			'surface-container-highest': scheme.surfaceContainerHighest,
			error: scheme.error,
			outline: scheme.outline,
			'surface-tint-color': scheme.surfaceTint,
		}))
			assert.equal(tokens[`--mdui-color-${name}-${mode}`], rgb(argb))
	}
	assert.notEqual(tokens['--mdui-color-primary-light'], tokens['--mdui-color-primary-dark'])
})

test('all accent colors produce independent light and dark dynamic schemes', () => {
	for (const { id, seed, ink } of theme.ACCENT_COLORS) {
		assert.match(seed, /^#[\da-f]{6}$/i)
		assert.ok(['black', 'white'].includes(ink))
		const tokens = theme.createThemeTokens({ accent: id, monet: true })
		assert.notEqual(tokens['--mdui-color-primary-light'], tokens['--mdui-color-primary-dark'], id)
		if (id !== 'default') {
			const systemColor = theme.createThemeTokens({ accent: id, monet: true }, { light: '#112233' })
			assert.equal(systemColor['--mdui-color-primary-light'], tokens['--mdui-color-primary-light'])
		}
	}
})

test('all palette styles and specification variants are supported where MCU provides them', () => {
	for (const style of theme.PALETTE_STYLES) {
		assert.equal(theme.supports2025(style), !['Rainbow', 'FruitSalad'].includes(style))
		for (const spec of theme.COLOR_SPECS) {
			const tokens = theme.createThemeTokens({ style, spec })
			assert.match(tokens['--mdui-color-primary-light'], /^\d{1,3}, \d{1,3}, \d{1,3}$/)
			assert.match(tokens['--mdui-color-primary-dark'], /^\d{1,3}, \d{1,3}, \d{1,3}$/)
		}
	}
	assert.notDeepEqual(theme.createThemeTokens({ style: 'Neutral' }), theme.createThemeTokens({ style: 'TonalSpot' }))
	assert.notDeepEqual(theme.createThemeTokens({ spec: '2021' }), theme.createThemeTokens({ spec: '2025' }))
	assert.equal(
		JSON.stringify(theme.createThemeTokens({ monet: false })),
		JSON.stringify(theme.createThemeTokens({ monet: false, accent: 'default', style: 'TonalSpot', spec: '2021' })),
	)
})

test('only the default accent follows resolved system wallpaper colors', () => {
	const colors = { light: '#345678', dark: '#765432' }
	const defaults = theme.createThemeTokens({}, colors)
	for (const mode of ['light', 'dark']) {
		const expected = schemeFor(colors[mode], mode, 'TonalSpot', '2025')
		assert.equal(defaults[`--mdui-color-primary-${mode}`], rgb(expected.primary))
	}
	assert.equal(JSON.stringify(theme.createThemeTokens({}, { dark: '#765432' })), JSON.stringify(theme.createThemeTokens({}, { light: '#765432' })))
	assert.equal(theme.createThemeTokens({ accent: 'red' }, colors)['--mdui-color-primary-light'], theme.createThemeTokens({ accent: 'red' })['--mdui-color-primary-light'])
})

test('Android system color output is parsed without accepting transparent ARGB seeds', () => {
	assert.deepEqual(theme.parseSystemPalette('light=#ff123456\ndark=#AABBCC'), { light: '#123456', dark: '#aabbcc' })
	assert.deepEqual(theme.parseSystemPalette('light=#00112233\ndark=not found'), {})
	assert.deepEqual(theme.parseSystemPalette('invalid=#ff123456\nlight=none\nlight=oops #ffeeddcc (resolved)'), { light: '#eeddcc' })
})

test('the offline theme bundle restores mode and palette before rendering', () => {
	const bundle = read(webroot + 'assets/theme.js')
	for (const mode of [null, 'light', 'dark', 'invalid']) {
		let themeClass = 'mdui-theme-auto'
		let injectedCss = ''
		const store = new Map([
			['nano.theme', mode],
			['nano.palette', JSON.stringify({ accent: 'sakura', style: 'Expressive', spec: '2021', monet: true })],
		])
		const events = []
		class TestEvent {
			constructor(name) {
				this.type = name
			}
		}
		runInNewContext(bundle, {
			localStorage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
			Event: TestEvent,
			globalThis: {},
			document: {
				hidden: true,
				createElement: (tag) => {
					assert.equal(tag, 'style')
					return {}
				},
				head: {
					append(style) {
						injectedCss = style.textContent
					},
				},
				addEventListener(name) {
					events.push(name)
				},
				dispatchEvent(event) {
					events.push(event.type)
				},
				documentElement: {
					classList: {
						replace(previous, next) {
							assert.equal(previous, themeClass)
							themeClass = next
						},
					},
				},
			},
			window: {},
		})
		assert.match(injectedCss, /--mdui-color-primary-light:/)
		assert.match(injectedCss, /--mdui-color-primary-dark:/)
		assert.equal(themeClass, `mdui-theme-${mode === 'light' || mode === 'dark' ? mode : 'auto'}`)
		assert.ok(events.includes('visibilitychange'))
	}
})

test('system palette lookup falls back and retries without exiting the manager shell', async () => {
	const style = {}
	const commands = []
	const replies = [
		[0, 'light=#ff123456', ''],
		[1, '', ''],
		[0, 'light=#ff123456', ''],
	]
	let refresh
	const host = {
		window: {},
		Event,
		ksu: {
			exec(command, options, callback) {
				commands.push(command)
				host.window[callback](...replies.shift())
			},
		},
		document: {
			createElement: () => style,
			head: { append() {} },
			addEventListener(name, handler) {
				if (name === 'visibilitychange') refresh = handler
			},
			dispatchEvent() {},
		},
	}
	runInNewContext(read(webroot + 'assets/theme.js'), host)
	const fallback = style.textContent
	await new Promise(setImmediate)
	const system = style.textContent
	assert.notEqual(system, fallback)
	refresh()
	await new Promise(setImmediate)
	assert.equal(style.textContent, fallback)
	refresh()
	await new Promise(setImmediate)
	assert.equal(style.textContent, system)
	for (const command of commands) assert.doesNotMatch(command, /\bexit\b/)
})

test('the WebUI ships only local assets and has no hand-written MCU color tables', () => {
	const css = read('./app.css')
	assert.doesNotMatch(css, /--mdui-color-[a-z-]+-(?:light|dark)\s*:/)
	assert.doesNotMatch(css, /--(?:tint|fill)\s*:\s*#[\da-f]+/i)
	const page = read(webroot + 'index.html')
	assert.match(page, /<head>[\s\S]*<script src="\.\/assets\/theme\.js"><\/script>[\s\S]*<script defer src="\.\/assets\/app\.js"><\/script>[\s\S]*<\/head>/)
	for (const [, url] of page.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
		if (url === 'data:,') continue
		assert.match(url, /^\.\/assets\/[\w.-]+$/)
		assert.ok(read(webroot + url.slice(2)), url)
	}
	for (const name of ['app.js', 'app.css', 'theme.js']) {
		const contents = read(webroot + 'assets/' + name)
		const runtime = contents.replaceAll('http://www.w3.org/2000/svg', '').replaceAll('http://www.apache.org/licenses/LICENSE-2.0', '')
		assert.doesNotMatch(runtime, /https?:\/\/|(?:url\(\s*|['"])\/\/[\w.-]+/i, name)
		assert.doesNotMatch(runtime, /\bimport\s*(?:\(|['"])/, name)
	}
})
