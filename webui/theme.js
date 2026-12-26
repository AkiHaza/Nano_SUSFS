import { DynamicScheme, Hct, TonalPalette, Variant, argbFromHex, blueFromArgb, greenFromArgb, lstarFromArgb, redFromArgb } from '@material/material-color-utilities'

export const NANO_SEED = '#007e6f'
export const COLOR_SPECS = ['2025', '2021']
export const ACCENT_COLORS = [
	{ id: 'default', seed: NANO_SEED },
	{ id: 'red', seed: '#f44336' },
	{ id: 'pink', seed: '#e91e63' },
	{ id: 'purple', seed: '#9c27b0' },
	{ id: 'deepPurple', seed: '#673ab7' },
	{ id: 'indigo', seed: '#3f51b5' },
	{ id: 'blue', seed: '#2196f3' },
	{ id: 'cyan', seed: '#00bcd4' },
	{ id: 'teal', seed: '#009688' },
	{ id: 'green', seed: '#4faf50' },
	{ id: 'yellow', seed: '#ffeb3b' },
	{ id: 'amber', seed: '#ffc107' },
	{ id: 'orange', seed: '#ff9800' },
	{ id: 'brown', seed: '#795548' },
	{ id: 'blueGrey', seed: '#607d8f' },
	{ id: 'sakura', seed: '#ff9ca8' },
].map(({ id, seed }) => ({ id, seed, ink: lstarFromArgb(argbFromHex(seed)) >= 50 ? 'black' : 'white' }))

const paletteVariants = {
	TonalSpot: Variant.TONAL_SPOT,
	Neutral: Variant.NEUTRAL,
	Vibrant: Variant.VIBRANT,
	Expressive: Variant.EXPRESSIVE,
	Rainbow: Variant.RAINBOW,
	FruitSalad: Variant.FRUIT_SALAD,
}
const accentHueOffsets = { blue: 65, violet: 120, amber: 255 }
const mduiRoles = [
	'primary',
	'onPrimary',
	'primaryContainer',
	'onPrimaryContainer',
	'inversePrimary',
	'secondary',
	'onSecondary',
	'secondaryContainer',
	'onSecondaryContainer',
	'tertiary',
	'onTertiary',
	'tertiaryContainer',
	'onTertiaryContainer',
	'background',
	'onBackground',
	'surface',
	'surfaceDim',
	'surfaceBright',
	'surfaceContainerLowest',
	'surfaceContainerLow',
	'surfaceContainer',
	'surfaceContainerHigh',
	'surfaceContainerHighest',
	'surfaceVariant',
	'onSurface',
	'onSurfaceVariant',
	'inverseSurface',
	'inverseOnSurface',
	'outline',
	'outlineVariant',
	'error',
	'onError',
	'errorContainer',
	'onErrorContainer',
	'shadow',
	'scrim',
	'surfaceTint',
]
const defaults = { accent: 'default', monet: true, style: 'TonalSpot', spec: '2025' }

export const PALETTE_STYLES = Object.keys(paletteVariants)

// MCU only implements the 2021 specification for these two variants.
export function supports2025(style) {
	return style !== 'Rainbow' && style !== 'FruitSalad'
}

function rgb(argb) {
	return [redFromArgb(argb), greenFromArgb(argb), blueFromArgb(argb)].join(', ')
}

export function normalizePalettePreferences(value) {
	const accent = ACCENT_COLORS.some(({ id }) => id === value?.accent) ? value.accent : defaults.accent
	const style = PALETTE_STYLES.includes(value?.style) ? value.style : defaults.style
	const spec = COLOR_SPECS.includes(value?.spec) ? value.spec : defaults.spec
	return { accent, monet: typeof value?.monet === 'boolean' ? value.monet : defaults.monet, style, spec }
}

export function parseSystemPalette(output) {
	const colors = {}
	for (const line of String(output ?? '').split(/\r?\n/)) {
		// Android prints either RGB or ARGB. Ignore transparent and malformed resources.
		const mode = /^(light|dark)=/i.exec(line)?.[1]?.toLowerCase()
		const value = [...line.matchAll(/#([\da-f]{8}|[\da-f]{6})/gi)].at(-1)?.[1]
		if (mode && value && (value.length === 6 || value.slice(0, 2).toLowerCase() === 'ff')) colors[mode] = `#${value.slice(-6).toLowerCase()}`
	}
	return colors
}

export function createThemeTokens(options = {}, systemSeeds = {}) {
	const preferences = normalizePalettePreferences(options)
	// Disabling Monet restores the original Nano palette without losing the user's choices.
	const { accent, style, spec } = preferences.monet ? preferences : { ...defaults, spec: '2021' }
	const manualSeed = ACCENT_COLORS.find(({ id }) => id === accent).seed
	const tokens = {}

	for (const mode of ['light', 'dark']) {
		const dark = mode === 'dark'
		const seed = preferences.monet && accent === 'default' ? (systemSeeds[mode] ?? systemSeeds.light ?? systemSeeds.dark ?? NANO_SEED) : manualSeed
		const source = Hct.fromInt(argbFromHex(seed))
		const scheme = new DynamicScheme({ sourceColorHct: source, variant: paletteVariants[style], isDark: dark, contrastLevel: 0, platform: 'phone', specVersion: spec })
		for (const role of mduiRoles) {
			const name = role === 'surfaceTint' ? 'surface-tint-color' : role.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
			tokens[`--mdui-color-${name}-${mode}`] = rgb(scheme[role])
		}
		for (const [name, offset] of Object.entries(accentHueOffsets)) {
			const palette = TonalPalette.fromHueAndChroma((source.hue + offset) % 360, source.chroma)
			tokens[`--nano-${name}-tint-${mode}`] = rgb(palette.tone(dark ? 85 : 30))
			tokens[`--nano-${name}-fill-${mode}`] = rgb(palette.tone(dark ? 28 : 92))
		}
	}
	return tokens
}

export function createThemeCss(options = {}, systemSeeds = {}) {
	const tokens = Object.entries(createThemeTokens(options, systemSeeds)).map(([name, value]) => `${name}: ${value};`)
	const accents = (mode) =>
		Object.keys(accentHueOffsets)
			.flatMap((name) => ['tint', 'fill'].map((role) => `--nano-${name}-${role}: var(--nano-${name}-${role}-${mode});`))
			.join('\n')
	return `
:root {
	${tokens.join('\n')}
	${accents('light')}
}
:root.mdui-theme-dark {
	${accents('dark')}
}
@media (prefers-color-scheme: dark) {
	:root.mdui-theme-auto {
		${accents('dark')}
	}
}`
}
