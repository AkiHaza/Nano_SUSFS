const categoryShape = [
	['general', 'tune--rounded'],
	['hide', 'visibility-off--outlined'],
	['system', 'settings--outlined'],
	['rules', 'rule-folder--outlined'],
	['tools', 'construction--rounded'],
]

const groupShape = {
	general: [
		[
			'basics',
			[
				['hide_sus_mnts_for_non_su_procs', 'visibility-off--outlined'],
				['enable_avc_log_spoofing', 'shield--outlined', 'blue'],
				['spoof_cmdline_or_bootconfig', 'terminal--rounded', 'violet'],
			],
		],
		[
			'logging',
			[
				['nano_logs', 'description--outlined', 'amber'],
				['enable_log', 'memory--rounded', 'blue'],
			],
		],
		['appearance', [['palette', 'palette--outlined']]],
	],
	hide: [
		[
			'apps',
			[
				['hide_third_party_apps', 'apps--rounded'],
				['hide_all_apps_with_uid_10000_and_above', 'manage-accounts--outlined', 'blue'],
				['hide_vector_injection', 'extension--outlined', 'violet'],
			],
		],
		[
			'system',
			[
				['hide_custom_recovery', 'system-update--rounded'],
				['hide_oem_unlocking_toggle', 'lock-open--rounded', 'blue'],
				['hide_suspicious_pty', 'terminal--rounded', 'violet'],
			],
		],
		[
			'files',
			[
				['paths_hiding__data_local_tmp', 'folder--outlined'],
				['tmpExceptions', 'folder-open--outlined'],
				['paths_hiding__non_standard_sdcard', 'sd-storage--outlined', 'blue'],
				['sdExceptions', 'folder-open--outlined', 'blue'],
				['paths_hiding__non_standard_sdcard_android', 'android--rounded', 'violet'],
			],
		],
	],
	system: [
		[
			'kernelIdentity',
			[
				['spoof_uname', 'memory--rounded'],
				['custom_spoof_uname', 'tune--rounded', 'blue'],
				['uname', 'edit--outlined', 'violet'],
			],
		],
		[
			'properties',
			[
				['spoof_system_properties', 'settings--outlined'],
				['hash', 'verified--outlined', 'blue'],
				['rom_props', 'tune--rounded', 'violet'],
				['pif_props', 'extension--outlined', 'amber'],
			],
		],
		[
			'romPaths',
			[
				['hide_custom_rom_paths', 'folder--outlined'],
				['hide_custom_rom_paths_2', 'folder-open--outlined', 'blue'],
				['hide_addon_d', 'folder--outlined', 'violet'],
				['hide_lineage_strings', 'description--outlined', 'amber'],
			],
		],
		[
			'systemFiles',
			[
				['spoof_hosts', 'description--outlined'],
				['spoof_libstagefright', 'article--outlined', 'blue'],
				['hide_framework_res_apk', 'science--outlined', 'amber'],
			],
		],
	],
	rules: [
		[
			'customRules',
			[
				['map', 'layers--rounded'],
				['path', 'folder--outlined', 'blue'],
				['loop', 'sync--rounded', 'violet'],
				['redirect', 'alt-route--rounded', 'amber'],
				['uid', 'manage-accounts--outlined'],
			],
		],
	],
	tools: [
		[
			'diagnostics',
			[
				['logs', 'description--outlined'],
				['mounts', 'storage--rounded', 'blue'],
			],
		],
		[
			'information',
			[
				['kernelInfo', 'memory--rounded', 'violet'],
				['aboutModule', 'info--outlined'],
			],
		],
		['configuration', [['reset', 'restart-alt--rounded', 'danger']]],
	],
}

const copy = {
	zh: {
		categories: {
			general: ['常规设置', '常规'],
			hide: ['隐藏设置', '隐藏'],
			system: ['系统设置', '系统'],
			rules: ['自定义规则', '规则'],
			tools: ['工具与日志', '工具'],
		},
		sections: {
			basics: '基础功能',
			logging: '日志记录',
			appearance: '外观',
			apps: '应用',
			system: '系统',
			files: '文件与路径',
			kernelIdentity: '内核标识',
			properties: '系统属性',
			romPaths: 'ROM 路径与字符串',
			systemFiles: '系统文件',
			customRules: '自定义规则',
			diagnostics: '诊断工具',
			information: '设备与模块',
			configuration: '配置管理',
		},
		rows: {
			hide_sus_mnts_for_non_su_procs: ['隐藏可疑挂载', '对非 SU 进程隐藏可疑挂载点'],
			enable_avc_log_spoofing: ['AVC 日志伪装', '修改 SELinux 日志，可能影响排错'],
			spoof_cmdline_or_bootconfig: ['伪装启动参数', '修改 cmdline 或 bootconfig'],
			nano_logs: ['Nano 模块日志', '记录模块启动和规则执行情况'],
			enable_log: ['SUSFS 内核日志', '在内核日志中记录 SUSFS 活动'],
			palette: ['主题配色', 'Monet 壁纸取色、强调色、配色风格和色彩规范'],
			hide_third_party_apps: ['隐藏第三方应用', '需要 HMA-OSS 支持'],
			hide_all_apps_with_uid_10000_and_above: ['隐藏 UID ≥ 10000 的应用', '需要 HMA-OSS 支持'],
			hide_vector_injection: ['隐藏 Vector 注入', 'Xposed 框架'],
			hide_custom_recovery: ['隐藏第三方 Recovery', 'TWRP 和 OrangeFox'],
			hide_oem_unlocking_toggle: ['隐藏 OEM 解锁开关', '开发者选项中的 OEM 解锁入口'],
			hide_suspicious_pty: ['隐藏可疑 PTY', '伪终端设备'],
			paths_hiding__data_local_tmp: ['隐藏临时文件', '/data/local/tmp'],
			tmpExceptions: ['临时目录例外', '指定不隐藏的文件或目录'],
			paths_hiding__non_standard_sdcard: ['隐藏非标准存储路径', '/sdcard'],
			sdExceptions: ['共享存储例外', '指定不隐藏的文件或目录'],
			paths_hiding__non_standard_sdcard_android: ['隐藏 Android 目录下的非标准路径', '保留 data、media 和 obb 目录'],
			spoof_uname: ['自动设置 uname', '自动配置内核发行号和版本'],
			custom_spoof_uname: ['使用自定义 uname', '自定义值优先于自动配置'],
			uname: ['编辑 uname', '内核发行号与版本字符串'],
			spoof_system_properties: ['伪装系统属性', '在启动时修改系统属性'],
			hash: ['验证启动哈希', 'ro.boot.vbmeta.digest'],
			rom_props: ['移除自定义 ROM 属性', '清理自定义 ROM 设置的属性'],
			pif_props: ['移除 Play Integrity Fix 属性', '清理 PIF 设置的属性'],
			hide_custom_rom_paths: ['隐藏自定义 ROM 路径', '可能导致部分应用无法运行'],
			hide_custom_rom_paths_2: ['扩展 ROM 路径隐藏', '包括系统缓存目录'],
			hide_addon_d: ['隐藏 addon.d', '/system/addon.d'],
			hide_lineage_strings: ['隐藏 LineageOS 字符串', '系统配置文件中的标识'],
			spoof_hosts: ['伪装 hosts 文件', '/system/etc/hosts'],
			spoof_libstagefright: ['伪装 libstagefright.so', '/system/lib64/libstagefright.so'],
			hide_framework_res_apk: ['隐藏 framework-res.apk', '实验性功能'],
			map: ['映射规则', 'SUS MAP'],
			path: ['路径规则', 'SUS PATH'],
			loop: ['循环路径规则', 'SUS PATH LOOP'],
			redirect: ['文件重定向', 'OPEN REDIRECT'],
			uid: ['应用过滤', 'SUS PATH UID FILTER'],
			logs: ['Nano 日志', '查看启动与规则执行记录'],
			mounts: ['可疑挂载', '查看当前的挂载点列表'],
			kernelInfo: ['设备信息', '查看系统、内核版本和已启用的 SUSFS 功能'],
			aboutModule: ['关于 Nano-SUSFS', '查看模块版本与许可信息'],
			reset: ['恢复默认设置', '保留所有自定义规则和例外列表'],
		},
	},
	en: {
		categories: {
			general: ['General settings', 'General'],
			hide: ['Hiding settings', 'Hiding'],
			system: ['System settings', 'System'],
			rules: ['Custom rules', 'Rules'],
			tools: ['Tools and logs', 'Tools'],
		},
		sections: {
			basics: 'Core features',
			logging: 'Logging',
			appearance: 'Appearance',
			apps: 'Applications',
			system: 'System',
			files: 'Files and paths',
			kernelIdentity: 'Kernel identity',
			properties: 'System properties',
			romPaths: 'ROM paths and strings',
			systemFiles: 'System files',
			customRules: 'Custom rules',
			diagnostics: 'Diagnostics',
			information: 'Device and module',
			configuration: 'Configuration',
		},
		rows: {
			hide_sus_mnts_for_non_su_procs: ['Hide suspicious mounts', 'Hide suspicious mount points from non-SU processes'],
			enable_avc_log_spoofing: ['Spoof AVC logs', 'Modify SELinux logs, which can affect troubleshooting'],
			spoof_cmdline_or_bootconfig: ['Spoof boot arguments', 'Modify cmdline or bootconfig'],
			nano_logs: ['Nano module logs', 'Record module startup and rule execution'],
			enable_log: ['SUSFS kernel logs', 'Record SUSFS activity in the kernel log'],
			palette: ['Color palette', 'Monet wallpaper colors, accent color, color style and specification'],
			hide_third_party_apps: ['Hide third-party apps', 'Requires HMA-OSS support'],
			hide_all_apps_with_uid_10000_and_above: ['Hide apps with UID ≥ 10000', 'Requires HMA-OSS support'],
			hide_vector_injection: ['Hide Vector injection', 'Xposed framework'],
			hide_custom_recovery: ['Hide custom recovery', 'TWRP and OrangeFox'],
			hide_oem_unlocking_toggle: ['Hide OEM unlocking', 'OEM unlocking entry in Developer options'],
			hide_suspicious_pty: ['Hide suspicious PTYs', 'Pseudo-terminal devices'],
			paths_hiding__data_local_tmp: ['Hide temporary files', '/data/local/tmp'],
			tmpExceptions: ['Temporary directory exceptions', 'Files or directories that should remain visible'],
			paths_hiding__non_standard_sdcard: ['Hide non-standard storage paths', '/sdcard'],
			sdExceptions: ['Shared storage exceptions', 'Files or directories that should remain visible'],
			paths_hiding__non_standard_sdcard_android: ['Hide non-standard Android paths', 'Keep the data, media, and obb directories'],
			spoof_uname: ['Set uname automatically', 'Configure the kernel release and version automatically'],
			custom_spoof_uname: ['Use custom uname', 'Custom values take priority over automatic configuration'],
			uname: ['Edit uname', 'Kernel release and version strings'],
			spoof_system_properties: ['Spoof system properties', 'Modify system properties during startup'],
			hash: ['Verified boot hash', 'ro.boot.vbmeta.digest'],
			rom_props: ['Remove custom ROM properties', 'Clean up properties set by custom ROMs'],
			pif_props: ['Remove Play Integrity Fix properties', 'Clean up properties set by PIF'],
			hide_custom_rom_paths: ['Hide custom ROM paths', 'May prevent some applications from working'],
			hide_custom_rom_paths_2: ['Extended ROM path hiding', 'Includes system cache directories'],
			hide_addon_d: ['Hide addon.d', '/system/addon.d'],
			hide_lineage_strings: ['Hide LineageOS strings', 'Identifiers in system configuration files'],
			spoof_hosts: ['Spoof hosts file', '/system/etc/hosts'],
			spoof_libstagefright: ['Spoof libstagefright.so', '/system/lib64/libstagefright.so'],
			hide_framework_res_apk: ['Hide framework-res.apk', 'Experimental feature'],
			map: ['Mapping rules', 'SUS MAP'],
			path: ['Path rules', 'SUS PATH'],
			loop: ['Loop path rules', 'SUS PATH LOOP'],
			redirect: ['File redirection', 'OPEN REDIRECT'],
			uid: ['Application filtering', 'SUS PATH UID FILTER'],
			logs: ['Nano logs', 'View startup and rule execution records'],
			mounts: ['Suspicious mounts', 'View the current mount-point list'],
			kernelInfo: ['Device information', 'View system and kernel versions and enabled SUSFS features'],
			aboutModule: ['About Nano-SUSFS', 'View the module version and license'],
			reset: ['Restore default settings', 'Keep all custom rules and exception lists'],
		},
	},
}

export const files = {
	map: 'custom_sus_map.txt',
	path: 'custom_sus_path.txt',
	loop: 'custom_sus_path_loop.txt',
	redirect: 'custom_open_redirect.txt',
	uid: 'custom_sus_path_uid_filter.txt',
	tmpExceptions: 'hide_data_local_tmp_exceptions.txt',
	sdExceptions: 'hide_non_standard_sdcard_paths_exceptions.txt',
}

export function getCatalogue(locale = 'en') {
	const language = locale === 'zh' ? 'zh' : 'en'
	const text = copy[language]
	const categories = categoryShape.map(([id, icon]) => {
		const [title, label] = text.categories[id]
		return { id, title, label, icon }
	})
	const groups = Object.fromEntries(
		Object.entries(groupShape).map(([category, sections]) => [
			category,
			Object.fromEntries(
				sections.map(([section, rows]) => [
					text.sections[section],
					rows.map(([key, glyph, color]) => {
						const [name, description] = text.rows[key]
						return [key, name, description, glyph, color]
					}),
				]),
			),
		]),
	)
	return { categories, groups, files }
}

export const { categories, groups } = getCatalogue('zh')
