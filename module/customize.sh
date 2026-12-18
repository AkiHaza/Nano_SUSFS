#!/bin/bash
# shellcheck disable=SC2154
KSU_MODULES_DIR=/data/adb/modules
source "${MODPATH}/utils.sh" || abort '[❌] Failed to load utils.sh'

echo ""
echo "███╗   ██╗ █████╗ ███╗   ██╗ ██████╗"
echo "████╗  ██║██╔══██╗████╗  ██║██╔═══██╗"
echo "██╔██╗ ██║███████║██╔██╗ ██║██║   ██║"
echo "██║╚██╗██║██╔══██║██║╚██╗██║██║   ██║"
echo "██║ ╚████║██║  ██║██║ ╚████║╚██████╔╝"
echo "╚═╝  ╚═══╝╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝"
echo ""

# Check Compatibility
if [[ -z "${KSU}" ]]; then
	abort '[❌] SUSFS is only for KernelSU or forks!'
fi

if [[ "${ARCH}" != "arm64" ]]; then
	abort '[❌] Only arm64 is supported!'
fi

if [[ ! -d "${DEST_BIN_DIR}" ]]; then
	abort "[❌] '${DEST_BIN_DIR}' does not exist. Installation aborted."
fi

cp -f "${MODPATH}/tools/susfs" "${DEST_BIN_DIR}"
chmod +x "${MODPATH}/inotify.sh" "${MODPATH}/post-boot.sh" "${MODPATH}/remove_sus_dir.sh" "${MODPATH}/remove_ksu_directory.sh"
chmod 755 "${SUSFS_BIN}"
ln -sf "${SUSFS_BIN}" "${DEST_BIN_DIR}/sus"       # For development
ln -sf "${SUSFS_BIN}" "${DEST_BIN_DIR}/ksu_susfs" # For compatibility

susfs_version=$(${SUSFS_BIN} show version)
case "${susfs_version}" in
v2.2.0 | v2.3.0 | v2.4.0 | v2.5.0) echo "[✅] Detected SUSFS version: ${susfs_version}" ;;
*) abort "[❌] Unsupported SUSFS version: ${susfs_version}" ;;
esac

# Disable other SUSFS modules
for module_id in susfs4ksu susfs_manager ReSuSFS; do
	module_dir="${KSU_MODULES_DIR}/${module_id}"
	[[ -d "${module_dir}" ]] || continue
	touch "${module_dir}/disable" && echo "[✅] Disabling ${module_id}"
done

echo "[✅] Preparing Nano persistent directory (${PERSISTENT_DIR})"
mkdir -p "${PERSISTENT_DIR}"

# Backup SUSFS binary
cp -pf "${SUSFS_BIN}" "${PERSISTENT_DIR}"

files="
custom_sus_map.txt
custom_kernel_umount.txt
custom_sus_path.txt
custom_sus_path_loop.txt
custom_open_redirect.txt
custom_sus_path_uid_filter.txt
remove_sus_dir_sdcard_android_data_media_obb.txt
hide_data_local_tmp_exceptions.txt
hide_non_standard_sdcard_paths_exceptions.txt
"
for file in ${files}; do
	if [[ ! -f "${PERSISTENT_DIR}/${file}" ]]; then
		touch "${PERSISTENT_DIR}/${file}" && echo "[✅] Added ${file}"
	fi
done

if [[ ! -f "${PERSISTENT_DIR}/config.sh" ]]; then
	cp "${MODPATH}/config.sh" "${PERSISTENT_DIR}" && echo '[✅] Added config.sh'
else
	while IFS='=' read -r key value || [[ -n "${key}" ]]; do
		# Skip empty lines or comments
		[[ -z "${key// /}" || "${key// /}" == "#"* ]] && continue

		grep -q "^${key}=" "${PERSISTENT_DIR}/config.sh" && continue
		echo "${key}=${value}" >> "${PERSISTENT_DIR}/config.sh"
		echo "[➕] Added missing key=value: ${key}=${value}"
	done < "${MODPATH}/config.sh"
fi

update_config_date

# Reset fake_files folder
[[ -d "${PERSISTENT_DIR}/fake_files" ]] && rm -rf "${PERSISTENT_DIR}/fake_files"
mkdir -p "${PERSISTENT_DIR}/fake_files"

# Hot install support
if [[ "${KSU_HAS_HOT_INSTALL}" == true ]]; then
	export MODULE_HOT_INSTALL_REQUEST=true
fi

update_module_description "Waiting for reboot ⏱️"
