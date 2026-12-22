import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { Hct, SchemeTonalSpot, argbFromHex, blueFromArgb, greenFromArgb, redFromArgb } from '@material/material-color-utilities'
import { NANO_SEED, createThemeCss, createThemeTokens } from './theme.js'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const webroot = '../module/webroot/'

test('MCU generates every MDUI color role in both modes from the Nano seed', () => {
	const tokens = createThemeTokens()
	const mduiCss = read(import.meta.resolve('mdui/mdui.css'))
	const source = Hct.fromInt(argbFromHex(NANO_SEED))

	for (const mode of ['light', 'dark']) {
		const roles = [...mduiCss.matchAll(new RegExp(`(--mdui-color-[a-z-]+-${mode}):`, 'g'))].map(([, name]) => name)
		assert.ok(roles.length > 30, `missing MDUI ${mode} roles`)
		for (const name of roles) assert.match(tokens[name], /^\d{1,3}, \d{1,3}, \d{1,3}$/, name)

		const scheme = new SchemeTonalSpot(source, mode === 'dark', 0)
		for (const [name, argb] of Object.entries({
			primary: scheme.primary,
			surface: scheme.surface,
			'surface-container-highest': scheme.surfaceContainerHighest,
			error: scheme.error,
			outline: scheme.outline,
			'surface-tint-color': scheme.surfaceTint,
		})) {
			assert.equal(tokens[`--mdui-color-${name}-${mode}`], [redFromArgb(argb), greenFromArgb(argb), blueFromArgb(argb)].join(', '))
		}
	}

	assert.notEqual(tokens['--mdui-color-primary-light'], tokens['--mdui-color-primary-dark'])
	assert.notEqual(createThemeTokens('#6750a4')['--nano-blue-fill-light'], tokens['--nano-blue-fill-light'])
})

test('the offline theme bundle injects the generated colors and restores the theme preference', () => {
	const bundle = read(webroot + 'assets/theme.js')

	for (const [savedMode, expectedMode] of [
		['light', 'light'],
		['dark', 'dark'],
		['auto', 'auto'],
		['invalid', 'auto'],
		[null, 'auto'],
	]) {
		let themeClass = 'mdui-theme-auto'
		let injectedCss
		runInNewContext(bundle, {
			localStorage: {
				getItem(key) {
					assert.equal(key, 'nano.theme')
					return savedMode
				},
			},
			document: {
				createElement(tag) {
					assert.equal(tag, 'style')
					return {}
				},
				head: {
					append(style) {
						injectedCss = style.textContent
					},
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
		})
		assert.equal(injectedCss, createThemeCss())
		assert.equal(themeClass, `mdui-theme-${expectedMode}`)
	}
})

test('the WebUI ships only local assets with no hand-written color tables', () => {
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
		// The SVG namespace and the MCU license notice are identifiers, not resource requests.
		const runtime = contents.replaceAll('http://www.w3.org/2000/svg', '').replaceAll('http://www.apache.org/licenses/LICENSE-2.0', '')
		assert.doesNotMatch(runtime, /https?:\/\/|(?:url\(\s*|['"])\/\/[\w.-]+/i, name)
		assert.doesNotMatch(runtime, /\bimport\s*(?:\(|['"])/, name)
	}
})
