# Changelog

## Unreleased

- Read Nano update metadata and release notes from `release` and download the ZIP for the advertised version.
- Remove unused legacy WebUI stylesheets and simplify module packaging.
- Add formatting and generated-asset checks to CI.

## v1.0.0

- Rebuild the WebUI as an offline MDUI 2 application with English and Simplified Chinese translations, a dedicated device information page, and locally bundled SVG icons.
- Generate light and dark Material 3 color schemes from the Nano teal seed with Material Color Utilities.
- Support SUSFS `v2.2.0`, `v2.3.0`, `v2.4.0`, and `v2.5.0` in the installer.
- Split boot work into a post-boot stage and bound the wait for shared storage; skip storage cleanup for that boot if storage is unavailable.
- Detect conflicting SUSFS modules and report them without changing the conflicting modules.
- Simplify the installer and remove obsolete device-management controls and the custom ROM probe.
- Keep a one-shot cleanup of legacy SUSFS marker directories when shared storage is available.
