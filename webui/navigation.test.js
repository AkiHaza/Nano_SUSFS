import assert from 'node:assert/strict'
import test from 'node:test'
import { createNavigation } from './navigation.js'

function harness({ locked = false, entries = [{ state: {}, url: '#general' }] } = {}) {
	let index = entries.length - 1
	let layers = []
	let renders = 0
	const pendingTraversals = []
	const history = {
		get state() {
			return entries[index].state
		},
		pushState(state, _title, url) {
			entries.splice(index + 1)
			entries.push({ state, url: url ?? entries[index].url })
			index += 1
		},
		replaceState(state, _title, url) {
			entries[index] = { state, url: url ?? entries[index].url }
		},
		go(distance) {
			pendingTraversals.push(distance)
		},
	}
	const navigation = createNavigation({
		history,
		renderPage() {
			renders += 1
		},
		getLayers: () => layers.filter((layer) => layer.open),
		isLocked: () => locked,
	})
	return {
		entries,
		history,
		navigation,
		get index() {
			return index
		},
		setLayers(value) {
			layers = value
		},
		get renders() {
			return renders
		},
		async flush() {
			while (pendingTraversals.length) {
				const distance = pendingTraversals.shift()
				index += distance
				assert.ok(index >= 0 && index < entries.length, 'unexpected history traversal')
				await Promise.resolve()
				navigation.pop()
			}
		},
	}
}

test('sync records open layers and back closes only the top layer', async () => {
	const app = harness()
	const first = { open: true }
	const second = { open: true }
	app.setLayers([first])
	app.navigation.sync()
	app.setLayers([first, second])
	app.navigation.sync()
	assert.deepEqual(
		app.entries.map(({ state }) => state.nanoLayers ?? 0),
		[0, 1, 2],
	)
	app.history.go(-1)
	await app.flush()
	assert.equal(second.open, false)
	assert.equal(first.open, true)
	app.navigation.sync()
	await app.flush()
	assert.equal(app.index, 1)
	app.history.go(-1)
	await app.flush()
	assert.equal(first.open, false)
	assert.equal(app.index, 0)
	assert.equal(app.entries.length, 3)
})

test('replacing the theme menu with a dialog preserves a single step above device information', async () => {
	const app = harness()
	app.navigation.navigate('device-info', true)
	app.setLayers([{ open: true }])
	app.navigation.sync()
	const dialog = { open: true }
	app.setLayers([dialog])
	app.navigation.sync()
	assert.equal(app.index, 2)
	app.history.go(-1)
	await app.flush()
	assert.equal(dialog.open, false)
	assert.deepEqual(app.history.state, { fromSettings: true })
	assert.equal(app.entries[app.index].url, '#device-info')
})

test('sync pushes one same-URL entry per newly opened layer', () => {
	const app = harness()
	app.setLayers([{ open: true }, { open: true }])
	app.navigation.sync()
	assert.deepEqual(
		app.entries.map(({ state }) => state.nanoLayers ?? 0),
		[0, 1, 2],
	)
	assert.equal(app.entries[1].url, '#general')
	assert.equal(app.entries[2].url, '#general')
})

test('manual close asynchronously removes its temporary record', async () => {
	const app = harness()
	const layer = { open: true }
	app.setLayers([layer])
	app.navigation.sync()
	layer.open = false
	app.setLayers([])
	app.navigation.sync()
	assert.equal(app.history.state.nanoLayers, 1)
	await app.flush()
	assert.equal(app.history.state.nanoLayers, undefined)
	assert.equal(app.entries.length, 2)
})

test('locked pop recreates the layer record without another go', async () => {
	const app = harness({ locked: true })
	const layer = { open: true }
	app.setLayers([layer])
	app.navigation.sync()
	app.history.go(-1)
	await app.flush()
	assert.equal(layer.open, true)
	assert.equal(app.history.state.nanoLayers, 1)
	assert.equal(app.entries.length, 2)
})

test('menu navigation replaces its record and renders once', () => {
	const app = harness()
	app.setLayers([{ open: true }])
	app.navigation.sync()
	const length = app.entries.length
	app.navigation.navigate('device-info', true)
	assert.equal(app.entries.length, length)
	assert.equal(app.history.state.fromSettings, true)
	assert.equal(app.history.state.nanoLayers, undefined)
	assert.equal(app.entries.at(-1).url, '#device-info')
	assert.equal(app.renders, 1)
})

test('refresh sync returns stale temporary history to the baseline', async () => {
	const app = harness({
		entries: [
			{ state: {}, url: '#general' },
			{ state: { nanoLayers: 1 }, url: '#general' },
			{ state: { nanoLayers: 2 }, url: '#general' },
		],
	})
	app.navigation.sync()
	await app.flush()
	assert.equal(app.history.state.nanoLayers, undefined)
	assert.equal(app.entries.length, 3)
})

test('forward to a temporary record does not leave a phantom open layer', async () => {
	const app = harness({
		entries: [
			{ state: {}, url: '#general' },
			{ state: { nanoLayers: 1 }, url: '#general' },
		],
	})
	app.history.go(-1)
	await app.flush()
	app.history.go(1)
	await app.flush()
	assert.equal(app.history.state.nanoLayers, undefined)
	assert.equal(app.index, 0)
	assert.equal(app.entries.length, 2)
})

test('navigation waits for in-flight manual-close cleanup', async () => {
	const app = harness()
	const layer = { open: true }
	app.setLayers([layer])
	app.navigation.sync()
	layer.open = false
	app.setLayers([])
	app.navigation.sync()
	app.navigation.navigate('device-info', true)
	assert.equal(app.renders, 0)
	await app.flush()
	assert.equal(app.renders, 1)
	assert.equal(app.history.state.fromSettings, true)
	assert.equal(app.history.state.nanoLayers, undefined)
	assert.equal(app.entries.at(-1).url, '#device-info')
})

test('sync after an in-flight close records layers opened before popstate', async () => {
	const app = harness()
	const first = { open: true }
	app.setLayers([first])
	app.navigation.sync()
	first.open = false
	app.setLayers([])
	app.navigation.sync()
	const second = { open: true }
	app.setLayers([second])
	app.navigation.sync()
	await app.flush()
	assert.equal(app.history.state.nanoLayers, 1)
	assert.equal(app.entries.at(-1).url, '#general')
})
