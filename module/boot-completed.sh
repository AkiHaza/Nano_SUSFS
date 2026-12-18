#!/bin/bash
# shellcheck disable=SC2154
MODDIR=${0%/*}
source "${MODDIR}/utils.sh" || exit 1
[[ -e "${PERSISTENT_DIR}/config.sh" ]] && source "${PERSISTENT_DIR}/config.sh"

# SU Compat
if [[ "${config_su_compat}" == "1" ]]; then
	${KSU_BIN} feature set su_compat 1
elif [[ "${config_su_compat}" == "0" ]]; then
	${KSU_BIN} feature set su_compat 0
fi

# Kernel Umount
if [[ "${config_kernel_umount}" == "1" ]]; then
	${KSU_BIN} feature set kernel_umount 1
elif [[ "${config_kernel_umount}" == "0" ]]; then
	${KSU_BIN} feature set kernel_umount 0
fi

# Hide SELinux modification
if [[ "${config_selinux_hide}" == "1" ]]; then
	${KSU_BIN} feature set selinux_hide 1
elif [[ "${config_selinux_hide}" == "0" ]]; then
	${KSU_BIN} feature set selinux_hide 0
fi

${KSU_BIN} feature save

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
