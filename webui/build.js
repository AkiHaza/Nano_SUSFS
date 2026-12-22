import { build, context } from 'esbuild'

const options = {
	entryPoints: { app: 'webui/app.js', theme: 'webui/theme-init.js' },
	outdir: 'module/webroot/assets',
	bundle: true,
	minify: true,
	format: 'iife', // Also works directly from file:// without a module loader.
	target: 'chrome93',
	charset: 'utf8',
	loader: { '.sh': 'text' },
	logLevel: 'info',
}

if (process.argv.includes('--serve')) {
	const server = await context(options)
	await server.watch()
	await server.serve({ host: '127.0.0.1', port: Number(process.env.PORT) || 5186, servedir: 'module/webroot' })
} else {
	await build(options)
}
