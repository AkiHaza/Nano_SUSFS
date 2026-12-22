import { createThemeCss } from './theme.js'

const style = document.createElement('style')
style.textContent = createThemeCss()
document.head.append(style)

let mode
try {
	mode = localStorage.getItem('nano.theme')
} catch {
	/* Storage may be unavailable in a WebView. */
}

if (mode === 'light' || mode === 'dark') {
	document.documentElement.classList.replace('mdui-theme-auto', `mdui-theme-${mode}`)
}
