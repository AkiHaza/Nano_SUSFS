export function createNavigation({ history, renderPage, getLayers, isLocked }) {
	let cleanupPending = false
	let pendingNavigation = null

	function sync() {
		if (cleanupPending) return

		// Keep one same-URL entry per layer so WebView can go back without changing the page.
		const depth = history.state?.nanoLayers ?? 0
		const layerCount = getLayers().length
		for (let nextDepth = depth + 1; nextDepth <= layerCount; nextDepth += 1) {
			history.pushState({ ...history.state, nanoLayers: nextDepth }, '')
		}
		if (layerCount < depth) {
			cleanupPending = true
			history.go(layerCount - depth)
		}
	}

	function pop() {
		// A manual close already changed the UI. Replay any action that arrived during history.go().
		if (cleanupPending) {
			cleanupPending = false
			if (pendingNavigation) {
				const { id, fromSettings } = pendingNavigation
				pendingNavigation = null
				navigate(id, fromSettings)
			} else {
				sync()
			}
			return
		}

		const layers = getLayers()
		const depth = history.state?.nanoLayers ?? 0
		if (isLocked() || depth > layers.length) return sync()
		for (let index = layers.length - 1; index >= depth; index -= 1) layers[index].open = false
		renderPage()
	}

	function navigate(id, fromSettings = false) {
		if (cleanupPending) {
			pendingNavigation = { id, fromSettings }
			return
		}

		const state = { fromSettings }
		if (history.state?.nanoLayers) history.replaceState(state, '', `#${id}`)
		else history.pushState(state, '', `#${id}`)
		renderPage()
	}

	return { sync, pop, navigate }
}
