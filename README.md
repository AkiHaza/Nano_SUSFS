# Nano - SUSFS

Nano is a KernelSU root module for configuring [SUSFS](https://gitlab.com/simonpunk/susfs4ksu). Its WebUI lets you check your SUSFS version, see which features your kernel supports, and edit custom rules. Nano applies your saved configuration at boot.

Nano aims to keep SUSFS configuration simple. Future changes will focus on making settings easier to find and use, without adding duplicate options or unrelated features.

## Requirements

- An ARM64 Android device running [KernelSU](https://github.com/tiann/KernelSU) or a compatible fork.
- A kernel with SUSFS built in. The installer accepts `v2.2.0`, `v2.3.0`, `v2.4.0`, and `v2.5.0`.

## Installation and setup

> **Before installing**, back up any settings you want to keep. Nano does not import settings from other modules.

If `susfs4ksu`, `susfs_manager`, or `ReSuSFS` is enabled, the installer stops and lists the conflicts without changing those modules. Disable the listed modules in KernelSU Manager before retrying.

1. Install the Nano ZIP in KernelSU Manager. Reboot after each installation or upgrade.
2. Open Nano's WebUI from the module list. Select the **Nano-SUSFS** title or **Tools → Device information** to see the device and kernel versions, SUSFS status, and enabled kernel features. Settings switches save automatically. Check the message after a change to see if you need to reboot.
3. Use the rules page to edit one rule file at a time and save your changes. Exceptions are in the hiding settings.

Enable logging in the general settings. Open the tools page to view Nano logs, inspect suspicious mounts, or restore the default configuration. Resetting settings keeps your saved rules and exceptions. Select **Tools → About Nano-SUSFS** to view the module version.

At boot, Nano waits up to two minutes for shared storage. If it is still locked, Nano skips the shared storage scans for that boot and reports **Shared storage unavailable** in KernelSU. Your saved settings stay unchanged. When shared storage is ready, Nano removes any `..5.u.S` directories from the shared storage root and `Android/data`, `Android/media`, and `Android/obb` once during boot.

Nano stores its settings in `/data/adb/nano/config.sh` and custom rules in the same directory. Uninstalling Nano deletes that directory. Back it up first if you want to keep your configuration.

## WebUI development

The module ships a ready-to-use offline WebUI. It uses the first language in the WebView's `navigator.languages`, falling back to `navigator.language` when that entry is missing. All Chinese language variants use Simplified Chinese. Other languages use English.

The entry point is `module/webroot/index.html`. Keep source JavaScript and style changes in `webui/`. The build writes `assets/app.js`, `assets/app.css` and `assets/theme.js`. Material Color Utilities generates the light and dark MDUI color tokens from the Nano-SUSFS teal seed (`#007E6F`) before the WebUI renders.

With Node.js 22.12+ and npm:

```sh
npm ci
npm run preview # http://127.0.0.1:5186/ (or set PORT)
npm run build
npm test
```

The preview uses sample device information and saves edits in browser storage only. In KernelSU Manager, the WebUI uses the official `kernelsu` package. MDUI 2 and the selected `@mdui/icons` SVG components are bundled locally. Rebuild after changing the UI, `module/config.sh` or the version in `update.json`. Commit the generated assets with the source; CI checks them before packaging.

## Credits

Thanks to [rrr333nnn333](https://github.com/rrr333nnn333), [simonpunk](https://gitlab.com/simonpunk), [KOWX712](https://github.com/KOWX712), and the contributors to [Magisk](https://github.com/topjohnwu/Magisk), [KernelSU](https://github.com/tiann/KernelSU), and [susfs4ksu](https://gitlab.com/simonpunk/susfs4ksu).

## License

Nano is licensed under the [GNU Affero General Public License v3.0](./LICENSE).
