import { exec } from 'kernelsu'
import { ACCENT_COLORS, PALETTE_STYLES, COLOR_SPECS, createThemeCss, normalizePalettePreferences, parseSystemPalette, supports2025 } from './theme.js'

const storageKey = 'nano.palette'
const style = document.createElement('style')
style.id = 'nano-generated-theme'
let preferences = normalizePalettePreferences()
let systemSeeds = {}
let reading = false

try {
	const mode = localStorage.getItem('nano.theme')
	if (mode === 'light' || mode === 'dark') document.documentElement.classList.replace('mdui-theme-auto', `mdui-theme-${mode}`)
	preferences = normalizePalettePreferences(JSON.parse(localStorage.getItem(storageKey)))
} catch {
	// Storage may be unavailable or contain invalid JSON.
}

// The head script owns MCU so the deferred app bundle doesn't need a second copy.
style.textContent = createThemeCss(preferences)
document.head.append(style)

function applyPalette() {
	style.textContent = createThemeCss(preferences, systemSeeds)
	document.dispatchEvent(new Event('nano-palette-change'))
}

function followsSystem() {
	return preferences.monet && preferences.accent === 'default'
}

// Resolve Android's current-user color resources, never the wallpaper file itself.
const readColors = `
user_id=$(am get-current-user 2>/dev/null)
case "$user_id" in ''|*[!0-9]*) user_id='' ;; esac
lookup() { cmd overlay lookup --user "$user_id" android "android:color/$1" 2>/dev/null; }
primary() {
  color=
  if [ -n "$user_id" ]; then
    color=$(lookup "system_primary_$1")
  case "$color" in *'#'*) ;; *) color=$(lookup "system_accent1_$2") ;; esac
  fi
  printf '%s=%s\\n' "$1" "$color"
}
primary light 600
primary dark 200
`

async function refreshSystemPalette() {
	if (!globalThis.ksu || reading || !followsSystem()) return
	reading = true
	try {
		const { errno, stdout } = await exec(readColors)
		const next = errno === 0 ? parseSystemPalette(stdout) : {}
		if (next.light === systemSeeds.light && next.dark === systemSeeds.dark) return
		systemSeeds = next
		// The user may have changed accent or style while Android was responding.
		if (followsSystem()) applyPalette()
	} catch {
		// The Nano seed remains available even if the host doesn't support overlay lookup.
	} finally {
		reading = false
	}
}

globalThis.nanoPalette = {
	accents: ACCENT_COLORS,
	styles: PALETTE_STYLES,
	specs: COLOR_SPECS,
	get preferences() {
		return { ...preferences }
	},
	get hasSystemColor() {
		return Boolean(systemSeeds.light || systemSeeds.dark)
	},
	get supports2025() {
		return supports2025(preferences.style)
	},
	set(changes) {
		const wasSystem = followsSystem()
		const next = normalizePalettePreferences({ ...preferences, ...changes })
		if (Object.keys(next).every((key) => next[key] === preferences[key])) return
		preferences = next
		try {
			localStorage.setItem(storageKey, JSON.stringify(preferences))
		} catch {
			// Keep the in-memory selection in WebViews without storage.
		}
		applyPalette()
		if (!wasSystem && followsSystem()) void refreshSystemPalette()
	},
}

document.addEventListener('visibilitychange', () => {
	if (!document.hidden) void refreshSystemPalette()
})
void refreshSystemPalette()
