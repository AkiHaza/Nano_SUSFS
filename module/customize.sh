#!/bin/bash
# shellcheck disable=SC2154
SKIPUNZIP=1
KSU_MODULES_DIR=/data/adb/modules

# Keep the banner within 31 ASCII columns on narrow installer screens.
cat <<'NANO'

 _   _    ___    _   _    ___
| \ | |  / _ \  | \ | |  / _ \
|  \| | | |_| | |  \| | | | | |
| |\  | |  _  | | |\  | | |_| |
|_| \_| |_| |_| |_| \_|  \___/
NANO

[[ -n "${KSU}" ]] || abort '! KernelSU or a compatible fork is required.'
[[ "${ARCH}" == arm64 ]] || abort '! Only ARM64 is supported.'

# KernelSU has already extracted the running script. Keep errors visible.
unzip -oq "${ZIPFILE}" -x 'META-INF/*' 'customize.sh' -d "${MODPATH}" || abort '! Failed to extract Nano.'
set_perm_recursive "${MODPATH}" 0 0 0755 0644 || abort '! Failed to set module permissions.'
source "${MODPATH}/utils.sh" || abort '! Failed to load utils.sh.'

[[ -d "${DEST_BIN_DIR}" ]] || abort "! Missing directory: ${DEST_BIN_DIR}"

cp -f "${MODPATH}/tools/susfs" "${DEST_BIN_DIR}" || abort '! Failed to install the SUSFS tool.'
chmod 755 "${SUSFS_BIN}" "${MODPATH}/inotify.sh" "${MODPATH}/post-boot.sh" \
	"${MODPATH}/remove_sus_dir.sh" "${MODPATH}/remove_ksu_directory.sh" || abort '! Failed to set executable permissions.'
ln -sf "${SUSFS_BIN}" "${DEST_BIN_DIR}/sus"       # For development
ln -sf "${SUSFS_BIN}" "${DEST_BIN_DIR}/ksu_susfs" # For compatibility

susfs_version=$("${SUSFS_BIN}" show version) || abort '! Failed to read the SUSFS version.'
case "${susfs_version}" in
v2.2.0 | v2.3.0 | v2.4.0 | v2.5.0) ui_print "- SUSFS ${susfs_version}" ;;
*) abort "! Unsupported SUSFS version: ${susfs_version:-unknown}" ;;
esac

# Disable other SUSFS modules
for module_id in susfs4ksu susfs_manager ReSuSFS; do
	module_dir="${KSU_MODULES_DIR}/${module_id}"
	[[ -d "${module_dir}" && ! -f "${module_dir}/disable" ]] || continue
	touch "${module_dir}/disable" && ui_print "- Disabled conflicting module: ${module_id}"
done

mkdir -p "${PERSISTENT_DIR}" || abort '! Failed to create the Nano data directory.'

# Backup SUSFS binary
cp -pf "${SUSFS_BIN}" "${PERSISTENT_DIR}"

files="
custom_sus_map.txt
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
		touch "${PERSISTENT_DIR}/${file}" || abort "! Failed to create ${file}."
	fi
done

if [[ ! -f "${PERSISTENT_DIR}/config.sh" ]]; then
	cp "${MODPATH}/config.sh" "${PERSISTENT_DIR}" || abort '! Failed to create config.sh.'
else
	while IFS='=' read -r key value || [[ -n "${key}" ]]; do
		# Skip empty lines or comments
		[[ -z "${key// /}" || "${key// /}" == "#"* ]] && continue

		grep -q "^${key}=" "${PERSISTENT_DIR}/config.sh" && continue
		printf '%s=%s\n' "${key}" "${value}" >> "${PERSISTENT_DIR}/config.sh" || abort '! Failed to update config.sh.'
	done < "${MODPATH}/config.sh"
fi

# Reset fake_files folder
[[ -d "${PERSISTENT_DIR}/fake_files" ]] && rm -rf "${PERSISTENT_DIR}/fake_files"
mkdir -p "${PERSISTENT_DIR}/fake_files"

# Hot install support
if [[ "${KSU_HAS_HOT_INSTALL}" == true ]]; then
	export MODULE_HOT_INSTALL_REQUEST=true
fi

update_module_description "Waiting for reboot ⏱️"
