#!/bin/bash
PERSISTENT_DIR=/data/adb/nano
DEST_BIN_DIR=/data/adb/ksu/bin

rm -rf "${PERSISTENT_DIR}"
rm -f "${DEST_BIN_DIR}/susfs" "${DEST_BIN_DIR}/sus" "${DEST_BIN_DIR}/ksu_susfs"
