import { Hct, SchemeTonalSpot, TonalPalette, argbFromHex, blueFromArgb, greenFromArgb, redFromArgb } from '@material/material-color-utilities'

export const NANO_SEED = '#007e6f'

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

// Keep the setting categories distinguishable using HCT hue rotations of the brand seed.
const accentHueOffsets = { blue: 65, violet: 120, amber: 255 }

function rgb(argb) {
	return [redFromArgb(argb), greenFromArgb(argb), blueFromArgb(argb)].join(', ')
}

export function createThemeTokens(seed = NANO_SEED) {
	const source = Hct.fromInt(argbFromHex(seed))
	const accents = Object.entries(accentHueOffsets).map(([name, offset]) => [name, TonalPalette.fromHueAndChroma((source.hue + offset) % 360, source.chroma)])
	const tokens = {}

	for (const mode of ['light', 'dark']) {
		const dark = mode === 'dark'
		const scheme = new SchemeTonalSpot(source, dark, 0)
		for (const role of mduiRoles) {
			// MDUI calls Material's surfaceTint role surface-tint-color.
			const name = role === 'surfaceTint' ? 'surface-tint-color' : role.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
			tokens[`--mdui-color-${name}-${mode}`] = rgb(scheme[role])
		}
		for (const [name, palette] of accents) {
			tokens[`--nano-${name}-tint-${mode}`] = rgb(palette.tone(dark ? 85 : 30))
			tokens[`--nano-${name}-fill-${mode}`] = rgb(palette.tone(dark ? 28 : 92))
		}
	}

	return tokens
}

export function createThemeCss() {
	const tokens = Object.entries(createThemeTokens()).map(([name, value]) => `${name}: ${value};`)
	const accents = (mode) =>
		Object.keys(accentHueOffsets)
			.flatMap((name) => ['tint', 'fill'].map((role) => `--nano-${name}-${role}: var(--nano-${name}-${role}-${mode});`))
			.join('\n')

	// Follow the same light, dark and auto selectors as MDUI for the app's custom roles.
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
