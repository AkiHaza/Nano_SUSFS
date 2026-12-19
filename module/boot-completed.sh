#!/bin/bash
# shellcheck disable=SC2154
MODDIR=${0%/*}
source "${MODDIR}/utils.sh" || exit 1
[[ -e "${PERSISTENT_DIR}/config.sh" ]] && source "${PERSISTENT_DIR}/config.sh"

# Set logcat buffer to 64KiB
if [[ "${config_shrink_buffer_size}" == "1" ]]; then
	logcat -G 64K
fi

update_module_description "Waiting for post-boot stage ⏱️"

# Run post-boot stage
sh "${MODDIR}/post-boot.sh" &

if [[ "${config_nano_logs}" == "1" ]]; then
	echo "✅ boot-completed.sh" >> "${PERSISTENT_DIR}/log.txt"
fi
