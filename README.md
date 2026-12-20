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
2. Open Nano's WebUI from the module list. Review enabled kernel features on **Home**, then open **SUSFS** to adjust settings and edit rules.
3. After editing custom rules, tap **APPLY** to save them. Some changes take effect immediately. Others require a reboot.

**Tools** lets you configure logging, view Nano logs, inspect suspicious mounts, and reset settings. Resetting settings keeps your saved rules and exceptions.

At boot, Nano waits up to two minutes for shared storage. If it is still locked, Nano skips the shared storage scans for that boot and reports **Shared storage unavailable** in KernelSU. Your saved settings stay unchanged. When shared storage is ready, Nano removes any `..5.u.S` directories from the shared storage root and `Android/data`, `Android/media`, and `Android/obb` once during boot.

Nano stores its settings in `/data/adb/nano/config.sh` and custom rules in the same directory. Uninstalling Nano deletes that directory. Back it up first if you want to keep your configuration.

## Credits

Thanks to [rrr333nnn333](https://github.com/rrr333nnn333), [simonpunk](https://gitlab.com/simonpunk), [KOWX712](https://github.com/KOWX712), and the contributors to [Magisk](https://github.com/topjohnwu/Magisk), [KernelSU](https://github.com/tiann/KernelSU), and [susfs4ksu](https://gitlab.com/simonpunk/susfs4ksu).

## License

Nano is licensed under the [GNU Affero General Public License v3.0](./LICENSE).
