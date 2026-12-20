#!/bin/bash
PERSISTENT_DIR=/data/adb/nano
DEST_BIN_DIR=/data/adb/ksu/bin
SUSFS_BIN="${DEST_BIN_DIR}/susfs"

# Leave replacement tools and unrelated links in the shared directory alone.
if [[ -f "${SUSFS_BIN}" && ! -L "${SUSFS_BIN}" ]] && cmp -s "${PERSISTENT_DIR}/susfs" "${SUSFS_BIN}"; then
	if [[ "$(readlink "${DEST_BIN_DIR}/ksu_susfs")" == "${SUSFS_BIN}" ]]; then
		rm -f "${DEST_BIN_DIR}/ksu_susfs"
	fi
	rm -f "${SUSFS_BIN}"
fi
rm -rf "${PERSISTENT_DIR}"
