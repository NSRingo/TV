import { URL } from "@nsnanocat/url";
import { Lodash as _, Console, fetch } from "@nsnanocat/util";

/**
 * @typedef {Object} BrandContext
 * @property {string|null} [pfm] - 请求的官方平台；desktop 或缺少时不补入 App，其他品牌据此选择宿主 / Official platform; desktop or missing values exclude Apps and select the host for other brands.
 * @property {string} [locale] - 响应入口已确定的语言；省略时使用英文 / Locale resolved by the response entrypoint; defaults to English when omitted.
 * @property {Omit<import('../types').Settings, 'Brands'> & {Brands: string[]}} settings - setENV 已将 Brands 转换为 ID 数组的请求设置 / Request settings with Brands resolved to IDs by setENV.
 */

/**
 * @typedef {Object} BrandConfig
 * @property {'Channel'|'App'} [brandType] - 第三方品牌接入类型，用于派生品牌标志和侧栏菜单分类。
 * @property {boolean} [isApSubscription] - 第三方订阅频道标志；指定时优先，省略时按 brandType 派生。
 * @property {boolean} [isFirstParty] - 第三方内置接入标志；指定时优先，省略时按 brandType 派生。
 * @property {string} id - Brand 完整 ID。
 * @property {string} name - 品牌名称。
 * @property {string} [url] - 频道 URL；第三方模板支持 {id} / Brand URL, supporting {id} in third-party templates.
 * @property {Object} tab - 苹果根导航或第三方频道子导航模板；共用分组保存在 #Config.ChannelsAndApps。
 * @property {string} [tab.title] - 苹果根导航标题；第三方子导航使用 Brand 标题。
 * @property {string} tab.type - 官方导航类型，只用于协议输出。
 * @property {'Target'} tab.destinationType - 官方导航目标类型。
 * @property {string[]} [tab.universalLinks] - 苹果根 tab 的通用链接。
 * @property {Object} [tab.target] - 苹果根 tab 的 Brand 目标。
 * @property {string} [tab.hexColor] - 官方导航背景色。
 * @property {Record<string, Object>} [tab.images] - 侧栏图像，defaultImage 可覆盖平台 App 图标 / Sidebar images, with defaultImage overriding the platform App icon.
 * @property {boolean} [tab.canBeHiddenFromNavigation] - 第三方子导航是否允许隐藏。
 * @property {Record<string, Object>} images - 以 appIcon、shelfItemImage 等字段为键的品牌图片 / Brand images keyed by fields such as appIcon and shelfItemImage.
 * @property {Object} images.appIcon - 默认方形 App 图标，用于 tvOS 以外的平台 / Default square App icon for platforms other than tvOS.
 * @property {Object} [images.tvOSAppIcon] - tvOS 专用横版 App 图标，省略时使用 images.appIcon / Rectangular tvOS App icon override, defaulting to images.appIcon when omitted.
 * @property {string[]} [appAdamIds] - 外部 App 的真实商店 ID / Actual App Store IDs of the external App.
 * @property {string[]} [appBundleIds] - 外部 App 的真实 bundle ID / Actual bundle IDs of the external App.
 * @property {string} [appName] - 外部 App 名称 / External App name.
 * @property {string} [appStoreUrl] - 外部 App 的商店链接 / External App Store URL.
 * @property {Record<'tahoma_watchnow'|'tahoma_searchlanding', Object>} [cards] - 苹果频道按官方页面根 ID 区分的卡片图片。
 * @property {Record<string, boolean>} [metadata] - 苹果品牌的公开能力标志，不含账户状态 / Public Apple brand capabilities, without account state.
 * @property {boolean} [isAppleTvPlus] - Apple TV+ 品牌标志 / Apple TV+ brand flag.
 * @property {boolean} [isItunes] - iTunes 品牌标志 / iTunes brand flag.
 * @property {boolean} [isTvAppBrand] - TV app 聚合品牌标志 / TV app aggregate brand flag.
 * @property {boolean} [isWatchlistEnabled] - 关注列表能力 / Watchlist capability.
 * @property {boolean} [shouldTrackPlayActivity] - 观看活动上报能力 / Playback activity tracking capability.
 * @property {boolean} [isConsented] - 缺少原站状态时采用的同意状态 / Consent state used when upstream state is absent.
 * @property {boolean} [isInstalled] - 缺少原站状态时采用的安装状态 / Installation state used when upstream state is absent.
 * @property {boolean} [isSubscribed] - 缺少原站状态时采用的订阅状态 / Subscription state used when upstream state is absent.
 * @property {string} [searchURL] - 第三方影视搜索端点。
 * @property {string} [website] - 第三方官网外链。
 * @property {string} [hexColor] - 第三方品牌背景色。
 */

/**
 * @typedef {Object} BrandSearchOptions
 * @property {string} searchTerm - 原始搜索词；频道名匹配忽略大小写及首尾空白。
 * @property {boolean} topResultsOnly - 主搜索是否仅合并到 TR；TR 导航始终合并到 TR。
 * @property {string} [lumenKey] - 本次设置的 X-Lumen-Key；缺省或空白时跳过 Lumen 搜索。
 */

/**
 * Apple TV Brand 注入器，按各方法入参原地修改 UTS 正文。
 * @author VirgilClyne
 * @version 1.3.2
 */
export default class InjectBrand {
	/**
	 * 按品牌设置和平台初始化配置；语言等参数由各注入方法传给 Build。
	 * Initialize brands for the selected settings and platform; injection methods pass locale and other context to builders.
	 * @param {Pick<BrandContext, 'settings'|'pfm'>} options - 品牌设置与官方平台 / Brand settings and official platform.
	 */
	constructor({ settings, pfm }) {
		this.Name = "InjectBrand";
		this.Version = "1.3.2";
		this.#Config.brands = this.#Config.brands.filter(({ id, brandType }) => settings.Brands.includes(id) && (brandType !== "App" || (pfm && pfm !== "desktop")));
		Console.log(`🟧 ${this.Name} v${this.Version}`);
	}

	/**
	 * 本地化已构建对象的指定字段；没有译文的字段保持原样。
	 * Localize selected fields of a built object, leaving fields without a translation unchanged.
	 * @private
	 * @param {Object} object - 本次 Build 构建的对象 / Object built for this response.
	 * @param {string[]} paths - 需要本地化的字段路径 / Field paths to localize.
	 * @param {string} [locale="en"] - 本次 Build 的语言，兼容请求头的下划线分隔符 / Locale for this build, allowing underscores from request headers.
	 * @returns {Object} 原对象引用 / The same object reference.
	 */
	#Localize(object, paths, locale = "en") {
		const names = {
			"Formula 1": { "zh-Hans": "一级方程式锦标赛", "zh-Hant": "一級方程式賽車", yue: "一級方程式", ja: "フォーミュラ1", ko: "포뮬러 1" },
			"Channels & Apps": { "zh-Hans": "频道和 App", "zh-Hant": "頻道和 App", yue: "頻道和 App", ja: "チャンネル＆アプリ", ko: "채널 및 앱" },
			"Friday Night Baseball": { ja: "Apple TV フライデーナイト ベースボール" },
			"Explore F1, MLS, and MLB": { "zh-Hans": "探索 F1、MLS 和 MLB", "zh-Hant": "探索 F1、MLS 和 MLB", yue: "探索 F1、MLS 和 MLB", ja: "F1、MLS、MLBをチェック", ko: "F1, MLS, MLB 둘러보기" },
			"Explore F1 and MLS on Apple TV": { "zh-Hans": "探索 Apple TV 上的 F1 和 MLS", "zh-Hant": "探索 Apple TV 上的 F1 和 MLS", yue: "探索 Apple TV 上的 F1 和 MLS", ja: "Apple TVでF1とMLSをチェック", ko: "Apple TV에서 F1과 MLS 살펴보기" },
		};
		const normalized = locale.trim().replaceAll("_", "-").toLowerCase();
		const language = normalized.split("-")[0] === "zh" ? (/^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(normalized) ? "zh-Hant" : "zh-Hans") : normalized.split("-")[0];
		for (const path of paths) {
			const value = names[_.get(object, path)]?.[language];
			if (value !== undefined) _.set(object, path, value);
		}
		return object;
	}

	/**
	 * 服务身份、原生 tab 和各场景素材；所有功能选择直接使用 ID。
	 * 苹果品牌及搜索素材来自美服搜索落地页；F1/MLS 首页素材来自原站体育导航行。
	 * Apple brand and search artwork comes from US Search Landing; F1/MLS Home artwork comes from the native sports navigation shelf.
	 * @type {{ChannelsAndApps: Object, appleOrder: string[], brands: BrandConfig[], epicShowcase: Object, profiles: {Sports: Object}, bricks: Object[]}}
	 */
	#Config = {
		// Apple TV 保留为可选品牌；未启用时仍作为 F1、MLS 的定位锚点。
		// Keep Apple TV as an optional brand and an ordering anchor for F1 and MLS when not selected.
		appleOrder: ["tvs.sbd.4000", "tvs.sbd.241000", "tvs.sbd.7000"],
		ChannelsAndApps: {
			id: "ChannelsAndApps",
			title: "Channels & Apps",
			type: "ChannelsAndApps",
			destinationType: "SubTabs",
			subTabsPlacementType: "ExpandedList",
			subTabs: [],
		},
		brands: [
			{
				id: "tvs.sbd.4000",
				name: "Apple TV",
				url: "https://tv.apple.com/us/channel/apple-tv/tvs.sbd.4000",

				tab: {
					destinationType: "Target",
					hexColor: "#000000",
					images: {
						boldImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPkFwcGxlX1RWX0xvZ29fcmVndWxhcjwvdGl0bGU+CiAgICA8ZyBpZD0iQXBwbGVfVFZfTG9nb19yZWd1bGFyIiBzdHJva2U9Im5vbmUiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCIgc3Ryb2tlLXdpZHRoPSIxIj4KICAgICAgICA8ZyBpZD0iVFYvU3F1YXJlL3dpdGhpbi1tYXJnaW5zIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LCAyNSkiIGZpbGw9IiNGRkZGRkYiPgogICAgICAgICAgICA8cGF0aCBkPSJNNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDEyLjgzMDY5MTggTDM5LjcyNzEyMjYsMTIuODMwNjkxOCBMMzkuNzI3MTIyNiwxOC40OTUzMzUxIEw0NC4zMzIyMDk1LDE4LjQ5NTMzNTEgTDQ0LjMzMjIwOTUsMzUuOTkzNzEyMSBDNDQuMzMyMjA5NSw0Mi4yNjc1MDAzIDQ2LjkzNzAyMzQsNDQuODI2NTY3OCA1My4zMjI5NTY0LDQ0LjgyNjU2NzggQzU0LjY3ODIyOCw0NC44MjY1Njc4IDU2LjE3MDkzMTMsNDQuNzEyMTUwNiA1Ni45NTI5MTIyLDQ0LjU0ODI4MzUgTDU3LjIzMDcxNCw0NC40OTAwODAzIEw1Ny4yMzA3MTQsMzguODA2OTY0MyBMNTYuODMyMjA3NiwzOC44NjQ0ODU1IEM1Ni40MjIyODYzLDM4LjkyMzY1NSA1NS4zNTgzMjIyLDM5LjAxMTQxNDUgNTQuNzI4NDY1MiwzOS4wMTE0MTQ1IEM1Mi4yOTAxODU0LDM5LjAxMTQxNDUgNTEuMjQ5ODk4NywzNy45MTk5ODk5IDUxLjI0OTg5ODcsMzUuMzYyMDU5IEw1MS4yNDk4OTg3LDE4LjQ5NTMzNTEgTDU3LjI2MDU1MDksMTguNDk1MzM1MSBMNTcuMjYwNTUwOSwxMi44MzA2OTE4IEw1MS4yNDk4OTg3LDEyLjgzMDY5MTggTDUxLjI0OTg5ODcsNS4zMTEzODgxNyBMNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDUuMzExMzg4MTcgWiIgaWQ9IlBhdGgiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgICAgICAgICA8cGF0aCBkPSJNMjcuMDY0OTQxOCwxMC44NzIxODY0IEMyMy4zODE2NDA3LDEwLjU5ODEwODEgMjAuMjU2ODI0OSwxMi45NDE1MjgxIDE4LjUxMzMzMTcsMTIuOTQxNTI4MSBDMTYuNzQ0NTIyMSwxMi45NDE1MjgxIDE0LjAxNzQ3NzksMTAuOTMxMjk5MSAxMS4xMjU3NjQ1LDEwLjk4NjI2MjUgQzcuMzI4NzY1OTksMTEuMDQyMTkyMiAzLjgyOTQwMzk2LDEzLjIwODU1ODMgMS44NzE1MTMwNCwxNi42Mjc4ODU5IEMtMi4wNzIxMjgxMSwyMy41MTMwOTI0IDAuODY0ODQ5NTY2LDMzLjcxNTQ4NjcgNC43MDYwOTUxNiwzOS4zMDI1NDQ1IEM2LjU4NTE1NTA5LDQyLjAzMjU4NDEgOC44MjYyMTYwMyw0NS4xMDkwNTgzIDExLjc2OTgwNTMsNDQuOTk3MDI4NCBDMTQuNjAzMTQ0Miw0NC44ODQ4Mjc4IDE1LjY3NTEzMjgsNDMuMTUzNzM1NyAxOS4wOTk5NTg3LDQzLjE1MzczNTcgQzIyLjUyMjc1LDQzLjE1MzczNTcgMjMuNDg4Mzg3Niw0NC45OTcwMjg0IDI2LjQ4NDUzMDgsNDQuOTQxODM3NCBDMjkuNTM0MjQ1Myw0NC44ODQ4Mjc4IDMxLjQ2NjQ4MDgsNDIuMTU1MjQzIDMzLjMzMTc1MjQsMzkuNDEwMDg0MSBDMzUuNDkwMTk2MiwzNi4yNDEzNjAxIDM2LjM3NzExNTYsMzMuMTczMTg0NiAzNi40Mjk3ODI2LDMzLjAxMTAyMjYgQzM2LjM2MjI1MzcsMzIuOTg1Mjc0NSAzMC40ODUwNzczLDMwLjcxNzIyMzIgMzAuNDI2MzA3MSwyMy45MDY0NzU5IEMzMC4zNzMyNDQ1LDE4LjIxMjMzMzIgMzUuMDQ3MTYwMywxNS40NzUxODg2IDM1LjI1OTY5MzEsMTUuMzQzNDM1NiBDMzIuNjA2NTYzNywxMS40MTMxMjQzIDI4LjUwODUzODEsMTAuOTc5ODM5NyAyNy4wNjQ5NDE4LDEwLjg3MjE4NjQgTDI3LjA2NDk0MTgsMTAuODcyMTg2NCBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yNC43OTIxNzg4LDcuMTg0MDA5NzIgQzI2LjM1NjUzNjMsNS4yODI0MDAyMiAyNy40MDg5NzI4LDIuNjM0MDk1MjIgMjcuMTE5MjQ3NywwIEMyNC44Njc3MzI0LDAuMDg5ODYyNjQ0MSAyMi4xNDQ3NTY4LDEuNTA4NDUzMzQgMjAuNTI5ODc5NiwzLjQwODg2OTI0IEMxOS4wODM3NDA0LDUuMDkyMzMwMjEgMTcuODEzNzQxOCw3Ljc4ODU1MDU3IDE4LjE1ODU2MzksMTAuMzY4OTMyOCBDMjAuNjY4MDQ1OCwxMC41NjM5NDc4IDIzLjIyOTIzNDEsOS4wODY4Njk2OSAyNC43OTIyMzU0LDcuMTg0MDY2NTcgTDI0Ljc5MjE3ODgsNy4xODQwMDk3MiBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwb2x5Z29uIGlkPSJQYXRoIiBmaWxsLXJ1bGU9Im5vbnplcm8iIHBvaW50cz0iODIuODE4NjkzMiAxMi44MzA2MzUgNzUuMzU3NTUwNCAzNy4wOTYwNDk5IDY3Ljg5NjQwNzcgMTIuODMwNjM1IDYwLjU5NTYzOTQgMTIuODMwNjM1IDcxLjc2MzE5NTYgNDQuNjMxNjA5NiA3OC44NTY5NjkgNDQuNjMxNjA5NiA5MCAxMi44MzA2MzUiPjwvcG9seWdvbj4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "bold",
						},
						defaultImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPkFwcGxlX1RWX0xvZ29fcmVndWxhcjwvdGl0bGU+CiAgICA8ZyBpZD0iQXBwbGVfVFZfTG9nb19yZWd1bGFyIiBzdHJva2U9Im5vbmUiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCIgc3Ryb2tlLXdpZHRoPSIxIj4KICAgICAgICA8ZyBpZD0iVFYvU3F1YXJlL3dpdGhpbi1tYXJnaW5zIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LCAyNSkiIGZpbGw9IiNGRkZGRkYiPgogICAgICAgICAgICA8cGF0aCBkPSJNNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDEyLjgzMDY5MTggTDM5LjcyNzEyMjYsMTIuODMwNjkxOCBMMzkuNzI3MTIyNiwxOC40OTUzMzUxIEw0NC4zMzIyMDk1LDE4LjQ5NTMzNTEgTDQ0LjMzMjIwOTUsMzUuOTkzNzEyMSBDNDQuMzMyMjA5NSw0Mi4yNjc1MDAzIDQ2LjkzNzAyMzQsNDQuODI2NTY3OCA1My4zMjI5NTY0LDQ0LjgyNjU2NzggQzU0LjY3ODIyOCw0NC44MjY1Njc4IDU2LjE3MDkzMTMsNDQuNzEyMTUwNiA1Ni45NTI5MTIyLDQ0LjU0ODI4MzUgTDU3LjIzMDcxNCw0NC40OTAwODAzIEw1Ny4yMzA3MTQsMzguODA2OTY0MyBMNTYuODMyMjA3NiwzOC44NjQ0ODU1IEM1Ni40MjIyODYzLDM4LjkyMzY1NSA1NS4zNTgzMjIyLDM5LjAxMTQxNDUgNTQuNzI4NDY1MiwzOS4wMTE0MTQ1IEM1Mi4yOTAxODU0LDM5LjAxMTQxNDUgNTEuMjQ5ODk4NywzNy45MTk5ODk5IDUxLjI0OTg5ODcsMzUuMzYyMDU5IEw1MS4yNDk4OTg3LDE4LjQ5NTMzNTEgTDU3LjI2MDU1MDksMTguNDk1MzM1MSBMNTcuMjYwNTUwOSwxMi44MzA2OTE4IEw1MS4yNDk4OTg3LDEyLjgzMDY5MTggTDUxLjI0OTg5ODcsNS4zMTEzODgxNyBMNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDUuMzExMzg4MTcgWiIgaWQ9IlBhdGgiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgICAgICAgICA8cGF0aCBkPSJNMjcuMDY0OTQxOCwxMC44NzIxODY0IEMyMy4zODE2NDA3LDEwLjU5ODEwODEgMjAuMjU2ODI0OSwxMi45NDE1MjgxIDE4LjUxMzMzMTcsMTIuOTQxNTI4MSBDMTYuNzQ0NTIyMSwxMi45NDE1MjgxIDE0LjAxNzQ3NzksMTAuOTMxMjk5MSAxMS4xMjU3NjQ1LDEwLjk4NjI2MjUgQzcuMzI4NzY1OTksMTEuMDQyMTkyMiAzLjgyOTQwMzk2LDEzLjIwODU1ODMgMS44NzE1MTMwNCwxNi42Mjc4ODU5IEMtMi4wNzIxMjgxMSwyMy41MTMwOTI0IDAuODY0ODQ5NTY2LDMzLjcxNTQ4NjcgNC43MDYwOTUxNiwzOS4zMDI1NDQ1IEM2LjU4NTE1NTA5LDQyLjAzMjU4NDEgOC44MjYyMTYwMyw0NS4xMDkwNTgzIDExLjc2OTgwNTMsNDQuOTk3MDI4NCBDMTQuNjAzMTQ0Miw0NC44ODQ4Mjc4IDE1LjY3NTEzMjgsNDMuMTUzNzM1NyAxOS4wOTk5NTg3LDQzLjE1MzczNTcgQzIyLjUyMjc1LDQzLjE1MzczNTcgMjMuNDg4Mzg3Niw0NC45OTcwMjg0IDI2LjQ4NDUzMDgsNDQuOTQxODM3NCBDMjkuNTM0MjQ1Myw0NC44ODQ4Mjc4IDMxLjQ2NjQ4MDgsNDIuMTU1MjQzIDMzLjMzMTc1MjQsMzkuNDEwMDg0MSBDMzUuNDkwMTk2MiwzNi4yNDEzNjAxIDM2LjM3NzExNTYsMzMuMTczMTg0NiAzNi40Mjk3ODI2LDMzLjAxMTAyMjYgQzM2LjM2MjI1MzcsMzIuOTg1Mjc0NSAzMC40ODUwNzczLDMwLjcxNzIyMzIgMzAuNDI2MzA3MSwyMy45MDY0NzU5IEMzMC4zNzMyNDQ1LDE4LjIxMjMzMzIgMzUuMDQ3MTYwMywxNS40NzUxODg2IDM1LjI1OTY5MzEsMTUuMzQzNDM1NiBDMzIuNjA2NTYzNywxMS40MTMxMjQzIDI4LjUwODUzODEsMTAuOTc5ODM5NyAyNy4wNjQ5NDE4LDEwLjg3MjE4NjQgTDI3LjA2NDk0MTgsMTAuODcyMTg2NCBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yNC43OTIxNzg4LDcuMTg0MDA5NzIgQzI2LjM1NjUzNjMsNS4yODI0MDAyMiAyNy40MDg5NzI4LDIuNjM0MDk1MjIgMjcuMTE5MjQ3NywwIEMyNC44Njc3MzI0LDAuMDg5ODYyNjQ0MSAyMi4xNDQ3NTY4LDEuNTA4NDUzMzQgMjAuNTI5ODc5NiwzLjQwODg2OTI0IEMxOS4wODM3NDA0LDUuMDkyMzMwMjEgMTcuODEzNzQxOCw3Ljc4ODU1MDU3IDE4LjE1ODU2MzksMTAuMzY4OTMyOCBDMjAuNjY4MDQ1OCwxMC41NjM5NDc4IDIzLjIyOTIzNDEsOS4wODY4Njk2OSAyNC43OTIyMzU0LDcuMTg0MDY2NTcgTDI0Ljc5MjE3ODgsNy4xODQwMDk3MiBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwb2x5Z29uIGlkPSJQYXRoIiBmaWxsLXJ1bGU9Im5vbnplcm8iIHBvaW50cz0iODIuODE4NjkzMiAxMi44MzA2MzUgNzUuMzU3NTUwNCAzNy4wOTYwNDk5IDY3Ljg5NjQwNzcgMTIuODMwNjM1IDYwLjU5NTYzOTQgMTIuODMwNjM1IDcxLjc2MzE5NTYgNDQuNjMxNjA5NiA3OC44NTY5NjkgNDQuNjMxNjA5NiA5MCAxMi44MzA2MzUiPjwvcG9seWdvbj4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "regular",
						},
						mediumImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPkFwcGxlX1RWX0xvZ29fcmVndWxhcjwvdGl0bGU+CiAgICA8ZyBpZD0iQXBwbGVfVFZfTG9nb19yZWd1bGFyIiBzdHJva2U9Im5vbmUiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCIgc3Ryb2tlLXdpZHRoPSIxIj4KICAgICAgICA8ZyBpZD0iVFYvU3F1YXJlL3dpdGhpbi1tYXJnaW5zIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LCAyNSkiIGZpbGw9IiNGRkZGRkYiPgogICAgICAgICAgICA8cGF0aCBkPSJNNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDEyLjgzMDY5MTggTDM5LjcyNzEyMjYsMTIuODMwNjkxOCBMMzkuNzI3MTIyNiwxOC40OTUzMzUxIEw0NC4zMzIyMDk1LDE4LjQ5NTMzNTEgTDQ0LjMzMjIwOTUsMzUuOTkzNzEyMSBDNDQuMzMyMjA5NSw0Mi4yNjc1MDAzIDQ2LjkzNzAyMzQsNDQuODI2NTY3OCA1My4zMjI5NTY0LDQ0LjgyNjU2NzggQzU0LjY3ODIyOCw0NC44MjY1Njc4IDU2LjE3MDkzMTMsNDQuNzEyMTUwNiA1Ni45NTI5MTIyLDQ0LjU0ODI4MzUgTDU3LjIzMDcxNCw0NC40OTAwODAzIEw1Ny4yMzA3MTQsMzguODA2OTY0MyBMNTYuODMyMjA3NiwzOC44NjQ0ODU1IEM1Ni40MjIyODYzLDM4LjkyMzY1NSA1NS4zNTgzMjIyLDM5LjAxMTQxNDUgNTQuNzI4NDY1MiwzOS4wMTE0MTQ1IEM1Mi4yOTAxODU0LDM5LjAxMTQxNDUgNTEuMjQ5ODk4NywzNy45MTk5ODk5IDUxLjI0OTg5ODcsMzUuMzYyMDU5IEw1MS4yNDk4OTg3LDE4LjQ5NTMzNTEgTDU3LjI2MDU1MDksMTguNDk1MzM1MSBMNTcuMjYwNTUwOSwxMi44MzA2OTE4IEw1MS4yNDk4OTg3LDEyLjgzMDY5MTggTDUxLjI0OTg5ODcsNS4zMTEzODgxNyBMNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDUuMzExMzg4MTcgWiIgaWQ9IlBhdGgiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgICAgICAgICA8cGF0aCBkPSJNMjcuMDY0OTQxOCwxMC44NzIxODY0IEMyMy4zODE2NDA3LDEwLjU5ODEwODEgMjAuMjU2ODI0OSwxMi45NDE1MjgxIDE4LjUxMzMzMTcsMTIuOTQxNTI4MSBDMTYuNzQ0NTIyMSwxMi45NDE1MjgxIDE0LjAxNzQ3NzksMTAuOTMxMjk5MSAxMS4xMjU3NjQ1LDEwLjk4NjI2MjUgQzcuMzI4NzY1OTksMTEuMDQyMTkyMiAzLjgyOTQwMzk2LDEzLjIwODU1ODMgMS44NzE1MTMwNCwxNi42Mjc4ODU5IEMtMi4wNzIxMjgxMSwyMy41MTMwOTI0IDAuODY0ODQ5NTY2LDMzLjcxNTQ4NjcgNC43MDYwOTUxNiwzOS4zMDI1NDQ1IEM2LjU4NTE1NTA5LDQyLjAzMjU4NDEgOC44MjYyMTYwMyw0NS4xMDkwNTgzIDExLjc2OTgwNTMsNDQuOTk3MDI4NCBDMTQuNjAzMTQ0Miw0NC44ODQ4Mjc4IDE1LjY3NTEzMjgsNDMuMTUzNzM1NyAxOS4wOTk5NTg3LDQzLjE1MzczNTcgQzIyLjUyMjc1LDQzLjE1MzczNTcgMjMuNDg4Mzg3Niw0NC45OTcwMjg0IDI2LjQ4NDUzMDgsNDQuOTQxODM3NCBDMjkuNTM0MjQ1Myw0NC44ODQ4Mjc4IDMxLjQ2NjQ4MDgsNDIuMTU1MjQzIDMzLjMzMTc1MjQsMzkuNDEwMDg0MSBDMzUuNDkwMTk2MiwzNi4yNDEzNjAxIDM2LjM3NzExNTYsMzMuMTczMTg0NiAzNi40Mjk3ODI2LDMzLjAxMTAyMjYgQzM2LjM2MjI1MzcsMzIuOTg1Mjc0NSAzMC40ODUwNzczLDMwLjcxNzIyMzIgMzAuNDI2MzA3MSwyMy45MDY0NzU5IEMzMC4zNzMyNDQ1LDE4LjIxMjMzMzIgMzUuMDQ3MTYwMywxNS40NzUxODg2IDM1LjI1OTY5MzEsMTUuMzQzNDM1NiBDMzIuNjA2NTYzNywxMS40MTMxMjQzIDI4LjUwODUzODEsMTAuOTc5ODM5NyAyNy4wNjQ5NDE4LDEwLjg3MjE4NjQgTDI3LjA2NDk0MTgsMTAuODcyMTg2NCBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yNC43OTIxNzg4LDcuMTg0MDA5NzIgQzI2LjM1NjUzNjMsNS4yODI0MDAyMiAyNy40MDg5NzI4LDIuNjM0MDk1MjIgMjcuMTE5MjQ3NywwIEMyNC44Njc3MzI0LDAuMDg5ODYyNjQ0MSAyMi4xNDQ3NTY4LDEuNTA4NDUzMzQgMjAuNTI5ODc5NiwzLjQwODg2OTI0IEMxOS4wODM3NDA0LDUuMDkyMzMwMjEgMTcuODEzNzQxOCw3Ljc4ODU1MDU3IDE4LjE1ODU2MzksMTAuMzY4OTMyOCBDMjAuNjY4MDQ1OCwxMC41NjM5NDc4IDIzLjIyOTIzNDEsOS4wODY4Njk2OSAyNC43OTIyMzU0LDcuMTg0MDY2NTcgTDI0Ljc5MjE3ODgsNy4xODQwMDk3MiBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwb2x5Z29uIGlkPSJQYXRoIiBmaWxsLXJ1bGU9Im5vbnplcm8iIHBvaW50cz0iODIuODE4NjkzMiAxMi44MzA2MzUgNzUuMzU3NTUwNCAzNy4wOTYwNDk5IDY3Ljg5NjQwNzcgMTIuODMwNjM1IDYwLjU5NTYzOTQgMTIuODMwNjM1IDcxLjc2MzE5NTYgNDQuNjMxNjA5NiA3OC44NTY5NjkgNDQuNjMxNjA5NiA5MCAxMi44MzA2MzUiPjwvcG9seWdvbj4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "medium",
						},
						regularImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPkFwcGxlX1RWX0xvZ29fcmVndWxhcjwvdGl0bGU+CiAgICA8ZyBpZD0iQXBwbGVfVFZfTG9nb19yZWd1bGFyIiBzdHJva2U9Im5vbmUiIGZpbGw9Im5vbmUiIGZpbGwtcnVsZT0iZXZlbm9kZCIgc3Ryb2tlLXdpZHRoPSIxIj4KICAgICAgICA8ZyBpZD0iVFYvU3F1YXJlL3dpdGhpbi1tYXJnaW5zIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1LCAyNSkiIGZpbGw9IiNGRkZGRkYiPgogICAgICAgICAgICA8cGF0aCBkPSJNNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDEyLjgzMDY5MTggTDM5LjcyNzEyMjYsMTIuODMwNjkxOCBMMzkuNzI3MTIyNiwxOC40OTUzMzUxIEw0NC4zMzIyMDk1LDE4LjQ5NTMzNTEgTDQ0LjMzMjIwOTUsMzUuOTkzNzEyMSBDNDQuMzMyMjA5NSw0Mi4yNjc1MDAzIDQ2LjkzNzAyMzQsNDQuODI2NTY3OCA1My4zMjI5NTY0LDQ0LjgyNjU2NzggQzU0LjY3ODIyOCw0NC44MjY1Njc4IDU2LjE3MDkzMTMsNDQuNzEyMTUwNiA1Ni45NTI5MTIyLDQ0LjU0ODI4MzUgTDU3LjIzMDcxNCw0NC40OTAwODAzIEw1Ny4yMzA3MTQsMzguODA2OTY0MyBMNTYuODMyMjA3NiwzOC44NjQ0ODU1IEM1Ni40MjIyODYzLDM4LjkyMzY1NSA1NS4zNTgzMjIyLDM5LjAxMTQxNDUgNTQuNzI4NDY1MiwzOS4wMTE0MTQ1IEM1Mi4yOTAxODU0LDM5LjAxMTQxNDUgNTEuMjQ5ODk4NywzNy45MTk5ODk5IDUxLjI0OTg5ODcsMzUuMzYyMDU5IEw1MS4yNDk4OTg3LDE4LjQ5NTMzNTEgTDU3LjI2MDU1MDksMTguNDk1MzM1MSBMNTcuMjYwNTUwOSwxMi44MzA2OTE4IEw1MS4yNDk4OTg3LDEyLjgzMDY5MTggTDUxLjI0OTg5ODcsNS4zMTEzODgxNyBMNDQuMzMyMjA5NSw1LjMxMTM4ODE3IEw0NC4zMzIyMDk1LDUuMzExMzg4MTcgWiIgaWQ9IlBhdGgiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgICAgICAgICA8cGF0aCBkPSJNMjcuMDY0OTQxOCwxMC44NzIxODY0IEMyMy4zODE2NDA3LDEwLjU5ODEwODEgMjAuMjU2ODI0OSwxMi45NDE1MjgxIDE4LjUxMzMzMTcsMTIuOTQxNTI4MSBDMTYuNzQ0NTIyMSwxMi45NDE1MjgxIDE0LjAxNzQ3NzksMTAuOTMxMjk5MSAxMS4xMjU3NjQ1LDEwLjk4NjI2MjUgQzcuMzI4NzY1OTksMTEuMDQyMTkyMiAzLjgyOTQwMzk2LDEzLjIwODU1ODMgMS44NzE1MTMwNCwxNi42Mjc4ODU5IEMtMi4wNzIxMjgxMSwyMy41MTMwOTI0IDAuODY0ODQ5NTY2LDMzLjcxNTQ4NjcgNC43MDYwOTUxNiwzOS4zMDI1NDQ1IEM2LjU4NTE1NTA5LDQyLjAzMjU4NDEgOC44MjYyMTYwMyw0NS4xMDkwNTgzIDExLjc2OTgwNTMsNDQuOTk3MDI4NCBDMTQuNjAzMTQ0Miw0NC44ODQ4Mjc4IDE1LjY3NTEzMjgsNDMuMTUzNzM1NyAxOS4wOTk5NTg3LDQzLjE1MzczNTcgQzIyLjUyMjc1LDQzLjE1MzczNTcgMjMuNDg4Mzg3Niw0NC45OTcwMjg0IDI2LjQ4NDUzMDgsNDQuOTQxODM3NCBDMjkuNTM0MjQ1Myw0NC44ODQ4Mjc4IDMxLjQ2NjQ4MDgsNDIuMTU1MjQzIDMzLjMzMTc1MjQsMzkuNDEwMDg0MSBDMzUuNDkwMTk2MiwzNi4yNDEzNjAxIDM2LjM3NzExNTYsMzMuMTczMTg0NiAzNi40Mjk3ODI2LDMzLjAxMTAyMjYgQzM2LjM2MjI1MzcsMzIuOTg1Mjc0NSAzMC40ODUwNzczLDMwLjcxNzIyMzIgMzAuNDI2MzA3MSwyMy45MDY0NzU5IEMzMC4zNzMyNDQ1LDE4LjIxMjMzMzIgMzUuMDQ3MTYwMywxNS40NzUxODg2IDM1LjI1OTY5MzEsMTUuMzQzNDM1NiBDMzIuNjA2NTYzNywxMS40MTMxMjQzIDI4LjUwODUzODEsMTAuOTc5ODM5NyAyNy4wNjQ5NDE4LDEwLjg3MjE4NjQgTDI3LjA2NDk0MTgsMTAuODcyMTg2NCBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yNC43OTIxNzg4LDcuMTg0MDA5NzIgQzI2LjM1NjUzNjMsNS4yODI0MDAyMiAyNy40MDg5NzI4LDIuNjM0MDk1MjIgMjcuMTE5MjQ3NywwIEMyNC44Njc3MzI0LDAuMDg5ODYyNjQ0MSAyMi4xNDQ3NTY4LDEuNTA4NDUzMzQgMjAuNTI5ODc5NiwzLjQwODg2OTI0IEMxOS4wODM3NDA0LDUuMDkyMzMwMjEgMTcuODEzNzQxOCw3Ljc4ODU1MDU3IDE4LjE1ODU2MzksMTAuMzY4OTMyOCBDMjAuNjY4MDQ1OCwxMC41NjM5NDc4IDIzLjIyOTIzNDEsOS4wODY4Njk2OSAyNC43OTIyMzU0LDcuMTg0MDY2NTcgTDI0Ljc5MjE3ODgsNy4xODQwMDk3MiBaIiBpZD0iUGF0aCIgZmlsbC1ydWxlPSJub256ZXJvIj48L3BhdGg+CiAgICAgICAgICAgIDxwb2x5Z29uIGlkPSJQYXRoIiBmaWxsLXJ1bGU9Im5vbnplcm8iIHBvaW50cz0iODIuODE4NjkzMiAxMi44MzA2MzUgNzUuMzU3NTUwNCAzNy4wOTYwNDk5IDY3Ljg5NjQwNzcgMTIuODMwNjM1IDYwLjU5NTYzOTQgMTIuODMwNjM1IDcxLjc2MzE5NTYgNDQuNjMxNjA5NiA3OC44NTY5NjkgNDQuNjMxNjA5NiA5MCAxMi44MzA2MzUiPjwvcG9seWdvbj4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "regular",
						},
					},
					target: {
						id: "tvs.sbd.4000",
						type: "Brand",
						url: "https://tv.apple.com/us/channel/apple-tv/tvs.sbd.4000",
					},
					title: "Apple TV",
					type: "Originals",
					universalLinks: ["https://tv.apple.com/channel/tvs.sbd.4000", "https://tv.apple.com/atv", "https://tv.apple.com/originals"],
				},
				metadata: {
					isApSubscription: true,
					isFirstParty: true,
					isAppleTvPlus: true,
					isTvAppBrand: false,
					isWatchlistEnabled: true,
					shouldTrackPlayActivity: true,
				},
				images: {
					appIcon: {
						height: 1024,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/74/61/a274610a-1537-0429-df1b-afacfad5a478/tvCalistoga-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/{w}x{h}.{f}",
						width: 1024,
					},
					blackLogo: {
						height: 1483,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Aszi6l3ojodS-VY0K0_xFw/{w}x{h}.{f}",
						width: 2983,
					},
					colorLogo: {
						height: 3000,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/ep5p_iruUEPRCp9E7RCLOA/{w}x{h}.{f}",
						width: 3000,
					},
					coverArt: {
						height: 1728,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/cx6uAQf2vJTyCdq3e_Otlw/{w}x{h}.{f}",
						width: 2880,
					},
					logoGlyph: {
						height: 540,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/WaKZAjYkuEvOizdGGTljxg/{w}x{h}.{f}",
						width: 960,
					},
					squareColorLogo: {
						height: 3000,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/rHiThi7uam2qAiJlhosA4g/{w}x{h}SWL.TVARHBL1.{f}?bColor=000000",
						width: 3000,
					},
					whiteLogo: {
						height: 1483,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/PC1Kf2TS2__FzsGmQOd4Mg/{w}x{h}.{f}",
						width: 2983,
					},
				},
				cards: {
					tahoma_watchnow: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(32,23,30) p:rgb(232,229,229) s:rgb(215,170,144) t:rgb(192,188,189) q:rgb(178,140,121)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features221/v4/d6/de/ec/d6deeceb-dbdc-8672-9486-fb9f970d0a14/1b67f27d-5a61-4bfb-a205-8c26a8db67ee.png/{w}x{h}sr.{f}",
						width: 2000,
					},
					tahoma_searchlanding: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(32,23,30) p:rgb(232,229,229) s:rgb(215,170,144) t:rgb(192,188,189) q:rgb(178,140,121)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features221/v4/d6/de/ec/d6deeceb-dbdc-8672-9486-fb9f970d0a14/1b67f27d-5a61-4bfb-a205-8c26a8db67ee.png/{w}x{h}sr.{f}",
						width: 2000,
					},
				},
			},
			{
				id: "tvs.sbd.241000",
				name: "Formula 1",
				url: "https://tv.apple.com/us/channel/formula-1/tvs.sbd.241000",

				tab: {
					destinationType: "Target",
					hexColor: "#000000",
					images: {
						boldImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPGcgc3Ryb2tlPSJub25lIiBmaWxsPSIjRkZGRkZGIj4KICAgICAgICA8cGF0aCBkPSJNNzMuMDAwMDAwMyw2MS41IEw5NiwzOC41IEw4Mi4xNTY4NzQ5LDM4LjUgTDU5LjE1NzM1NDQsNjEuNSBMNzMuMDAwMDAwMyw2MS41IFogTTY5LjcwMjM3NTMsNDguNTE2NSBMNDEuODU5NDM3Nyw0OC41MTY1IEMzMy4zNzM4NzUxLDQ4LjUxNjUgMzEuODg4OTM3Niw0OC45NjY0Mzc1IDI4LjI1NDQ1ODQsNTIuNjAwOTE2NyBDMjQuODU1MjUwMSw1Ni4wMDAxMjUgMTkuMzMzODEyNiw2MS41IDE5LjMzMzgxMjYsNjEuNSBMMzEuMzk0OTE2OCw2MS41IEwzNC4yNzIzMTI2LDU4LjYyMjYwNDIgQzM2LjE2NDA2MjYsNTYuNzMwODU0MiAzNy4xMzk2NDYsNTYuNTM0ODc1IDQxLjExMTkzNzcsNTYuNTM0ODc1IEw2MS42ODQ0Nzk0LDU2LjUzNDg3NSBMNjkuNzAyMzc1Myw0OC41MTY1IFogTTI3Ljg4MzEwNDMsNTAuOTYwNzI5MiBDMjUuMzcyNzUwMSw1My4zMjkyNSAxOS45MTA3MjkyLDU4LjYzNTA2MjUgMTYuOTY2NzI5Miw2MS41IEw0LDYxLjUgQzQsNjEuNSAxNC4zOTAyNSw1MS4xMzk5Mzc1IDIwLjE2NTE2NjcsNDUuNDU1NTgzMyBDMjYuMTE0OTc5MywzOS43OTE4MzMzIDI5LjA4MTAyMDksMzguNSAzOS45OTQwNDE4LDM4LjUgTDc5LjcxOTM1NDUsMzguNSBMNzEuMTE3ODMzNiw0Ny4xMDEwNDE3IEw0MC44MDA5NTg1LDQ3LjEwMTA0MTcgQzMzLjEzMjg1NDMsNDcuMTAxMDQxNyAzMS40MDk3NzA5LDQ3LjYzMjQzNzUgMjcuODgzMTA0Myw1MC45NjA3MjkyIFoiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgPC9nPgo8L3N2Zz4=",
							format: "embeddedSvg",
							weight: "bold",
						},
						defaultImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPGcgc3Ryb2tlPSJub25lIiBmaWxsPSIjRkZGRkZGIj4KICAgICAgICA8cGF0aCBkPSJNNzMuMDAwMDAwMyw2MS41IEw5NiwzOC41IEw4Mi4xNTY4NzQ5LDM4LjUgTDU5LjE1NzM1NDQsNjEuNSBMNzMuMDAwMDAwMyw2MS41IFogTTY5LjcwMjM3NTMsNDguNTE2NSBMNDEuODU5NDM3Nyw0OC41MTY1IEMzMy4zNzM4NzUxLDQ4LjUxNjUgMzEuODg4OTM3Niw0OC45NjY0Mzc1IDI4LjI1NDQ1ODQsNTIuNjAwOTE2NyBDMjQuODU1MjUwMSw1Ni4wMDAxMjUgMTkuMzMzODEyNiw2MS41IDE5LjMzMzgxMjYsNjEuNSBMMzEuMzk0OTE2OCw2MS41IEwzNC4yNzIzMTI2LDU4LjYyMjYwNDIgQzM2LjE2NDA2MjYsNTYuNzMwODU0MiAzNy4xMzk2NDYsNTYuNTM0ODc1IDQxLjExMTkzNzcsNTYuNTM0ODc1IEw2MS42ODQ0Nzk0LDU2LjUzNDg3NSBMNjkuNzAyMzc1Myw0OC41MTY1IFogTTI3Ljg4MzEwNDMsNTAuOTYwNzI5MiBDMjUuMzcyNzUwMSw1My4zMjkyNSAxOS45MTA3MjkyLDU4LjYzNTA2MjUgMTYuOTY2NzI5Miw2MS41IEw0LDYxLjUgQzQsNjEuNSAxNC4zOTAyNSw1MS4xMzk5Mzc1IDIwLjE2NTE2NjcsNDUuNDU1NTgzMyBDMjYuMTE0OTc5MywzOS43OTE4MzMzIDI5LjA4MTAyMDksMzguNSAzOS45OTQwNDE4LDM4LjUgTDc5LjcxOTM1NDUsMzguNSBMNzEuMTE3ODMzNiw0Ny4xMDEwNDE3IEw0MC44MDA5NTg1LDQ3LjEwMTA0MTcgQzMzLjEzMjg1NDMsNDcuMTAxMDQxNyAzMS40MDk3NzA5LDQ3LjYzMjQzNzUgMjcuODgzMTA0Myw1MC45NjA3MjkyIFoiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgPC9nPgo8L3N2Zz4=",
							format: "embeddedSvg",
							weight: "regular",
						},
						mediumImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPGcgc3Ryb2tlPSJub25lIiBmaWxsPSIjRkZGRkZGIj4KICAgICAgICA8cGF0aCBkPSJNNzMuMDAwMDAwMyw2MS41IEw5NiwzOC41IEw4Mi4xNTY4NzQ5LDM4LjUgTDU5LjE1NzM1NDQsNjEuNSBMNzMuMDAwMDAwMyw2MS41IFogTTY5LjcwMjM3NTMsNDguNTE2NSBMNDEuODU5NDM3Nyw0OC41MTY1IEMzMy4zNzM4NzUxLDQ4LjUxNjUgMzEuODg4OTM3Niw0OC45NjY0Mzc1IDI4LjI1NDQ1ODQsNTIuNjAwOTE2NyBDMjQuODU1MjUwMSw1Ni4wMDAxMjUgMTkuMzMzODEyNiw2MS41IDE5LjMzMzgxMjYsNjEuNSBMMzEuMzk0OTE2OCw2MS41IEwzNC4yNzIzMTI2LDU4LjYyMjYwNDIgQzM2LjE2NDA2MjYsNTYuNzMwODU0MiAzNy4xMzk2NDYsNTYuNTM0ODc1IDQxLjExMTkzNzcsNTYuNTM0ODc1IEw2MS42ODQ0Nzk0LDU2LjUzNDg3NSBMNjkuNzAyMzc1Myw0OC41MTY1IFogTTI3Ljg4MzEwNDMsNTAuOTYwNzI5MiBDMjUuMzcyNzUwMSw1My4zMjkyNSAxOS45MTA3MjkyLDU4LjYzNTA2MjUgMTYuOTY2NzI5Miw2MS41IEw0LDYxLjUgQzQsNjEuNSAxNC4zOTAyNSw1MS4xMzk5Mzc1IDIwLjE2NTE2NjcsNDUuNDU1NTgzMyBDMjYuMTE0OTc5MywzOS43OTE4MzMzIDI5LjA4MTAyMDksMzguNSAzOS45OTQwNDE4LDM4LjUgTDc5LjcxOTM1NDUsMzguNSBMNzEuMTE3ODMzNiw0Ny4xMDEwNDE3IEw0MC44MDA5NTg1LDQ3LjEwMTA0MTcgQzMzLjEzMjg1NDMsNDcuMTAxMDQxNyAzMS40MDk3NzA5LDQ3LjYzMjQzNzUgMjcuODgzMTA0Myw1MC45NjA3MjkyIFoiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgPC9nPgo8L3N2Zz4=",
							format: "embeddedSvg",
							weight: "medium",
						},
						regularImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPGcgc3Ryb2tlPSJub25lIiBmaWxsPSIjRkZGRkZGIj4KICAgICAgICA8cGF0aCBkPSJNNzMuMDAwMDAwMyw2MS41IEw5NiwzOC41IEw4Mi4xNTY4NzQ5LDM4LjUgTDU5LjE1NzM1NDQsNjEuNSBMNzMuMDAwMDAwMyw2MS41IFogTTY5LjcwMjM3NTMsNDguNTE2NSBMNDEuODU5NDM3Nyw0OC41MTY1IEMzMy4zNzM4NzUxLDQ4LjUxNjUgMzEuODg4OTM3Niw0OC45NjY0Mzc1IDI4LjI1NDQ1ODQsNTIuNjAwOTE2NyBDMjQuODU1MjUwMSw1Ni4wMDAxMjUgMTkuMzMzODEyNiw2MS41IDE5LjMzMzgxMjYsNjEuNSBMMzEuMzk0OTE2OCw2MS41IEwzNC4yNzIzMTI2LDU4LjYyMjYwNDIgQzM2LjE2NDA2MjYsNTYuNzMwODU0MiAzNy4xMzk2NDYsNTYuNTM0ODc1IDQxLjExMTkzNzcsNTYuNTM0ODc1IEw2MS42ODQ0Nzk0LDU2LjUzNDg3NSBMNjkuNzAyMzc1Myw0OC41MTY1IFogTTI3Ljg4MzEwNDMsNTAuOTYwNzI5MiBDMjUuMzcyNzUwMSw1My4zMjkyNSAxOS45MTA3MjkyLDU4LjYzNTA2MjUgMTYuOTY2NzI5Miw2MS41IEw0LDYxLjUgQzQsNjEuNSAxNC4zOTAyNSw1MS4xMzk5Mzc1IDIwLjE2NTE2NjcsNDUuNDU1NTgzMyBDMjYuMTE0OTc5MywzOS43OTE4MzMzIDI5LjA4MTAyMDksMzguNSAzOS45OTQwNDE4LDM4LjUgTDc5LjcxOTM1NDUsMzguNSBMNzEuMTE3ODMzNiw0Ny4xMDEwNDE3IEw0MC44MDA5NTg1LDQ3LjEwMTA0MTcgQzMzLjEzMjg1NDMsNDcuMTAxMDQxNyAzMS40MDk3NzA5LDQ3LjYzMjQzNzUgMjcuODgzMTA0Myw1MC45NjA3MjkyIFoiIGZpbGwtcnVsZT0ibm9uemVybyI+PC9wYXRoPgogICAgPC9nPgo8L3N2Zz4=",
							format: "embeddedSvg",
							weight: "regular",
						},
					},
					target: {
						id: "tvs.sbd.241000",
						type: "Brand",
						url: "https://tv.apple.com/us/channel/formula-1/tvs.sbd.241000",
					},
					title: "Formula 1",
					type: "Grevy",
					universalLinks: ["https://tv.apple.com/f1"],
				},
				metadata: {
					isApSubscription: true,
					isFirstParty: true,
					isAppleTvPlus: false,
					isTvAppBrand: false,
					isWatchlistEnabled: true,
					shouldTrackPlayActivity: true,
				},
				images: {
					appIcon: {
						height: 1024,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/74/61/a274610a-1537-0429-df1b-afacfad5a478/tvCalistoga-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/{w}x{h}.{f}",
						width: 1024,
					},
					blackLogo: {
						height: 750,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Y_R2ZJKNFYvhFkiYaXVOag/{w}x{h}.{f}",
						width: 3000,
					},
					colorLogo: {
						height: 3000,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/oHjtqHYVLwrqU0aEH2Z4aA/{w}x{h}.{f}",
						width: 3000,
					},
					coverArt: {
						height: 2160,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/UtmzUTJfNIro1jxbT5b17Q/{w}x{h}.{f}",
						width: 3840,
					},
					logoGlyph: {
						height: 540,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/_n3Zeia0obt4SDPsRCY3cA/{w}x{h}.{f}",
						width: 960,
					},
					squareColorLogo: {
						height: 3000,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/hxicL9dDhYh2W0Hkt44igw/{w}x{h}SWL.TVARHBL1.{f}?bColor=000000",
						width: 3000,
					},
					whiteLogo: {
						height: 750,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/q_wAJyObzza-ORtak5B4fg/{w}x{h}.{f}",
						width: 3000,
					},
				},
				cards: {
					tahoma_watchnow: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(210,220,227) p:rgb(12,9,9) s:rgb(89,8,2) t:rgb(52,51,53) q:rgb(113,51,47)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/83/cb/da/83cbda10-5c59-c960-2a0a-1b80fd309987/a7de939d-fa92-446d-b14c-59f0c4178d81.png/{w}x{h}sr.{f}",
						width: 2000,
					},
					tahoma_searchlanding: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(210,220,227) p:rgb(12,9,9) s:rgb(89,8,2) t:rgb(52,51,53) q:rgb(113,51,47)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/77/d6/14/77d6147d-dc6f-7f81-dd9f-1ecd0a4a8f01/4998f63d-417f-464b-9b88-0cd8881413e4.png/{w}x{h}sr.{f}",
						width: 2000,
					},
				},
			},
			{
				id: "tvs.sbd.7000",
				name: "MLS",
				url: "https://tv.apple.com/us/channel/mls/tvs.sbd.7000",

				tab: {
					destinationType: "Target",
					hexColor: "#000000",
					images: {
						boldImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPlNpZGViYXIgQ29yZSBEZXN0aW5hdGlvbiBTVkcgQXNzZXRzL0JvbGQvbWxzLmNyZXN0LmJvbGQ8L3RpdGxlPgogICAgPGcgaWQ9IlNpZGViYXItQ29yZS1EZXN0aW5hdGlvbi1TVkctQXNzZXRzL0JvbGQvbWxzLmNyZXN0IiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj4KICAgICAgICA8cmVjdCBpZD0iQm91bmRpbmctQm94IiB4PSIwIiB5PSIwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PC9yZWN0PgogICAgICAgIDxnIGlkPSJtbHMuY3Jlc3QiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEyLjYwMTUsIDEzLjQpIiBmaWxsPSIjRkZGRkZGIiBmaWxsLXJ1bGU9Im5vbnplcm8iPgogICAgICAgICAgICA8cGF0aCBkPSJNMjguOTIwODc1LDI5LjMyMDEyIEwyOC4wMzY1NzUsMjYuNjY3MzIgTDI3LjI1MDU3NSwyOS4zMjAxMiBMMjQuNDk5NDc1LDI5LjMyMDEyIEwyNi42NjEwNzUsMzAuODkyMTIgTDI1Ljg3NDk3NSwzMy40NDY3MiBMMjguMDM2NTc1LDMxLjg3NDYyIEwzMC4yOTYzNzUsMzMuNDQ2NzIgTDI5LjQxMjA3NSwzMC44OTIxMiBMMzEuNTczNjc1LDI5LjMyMDEyIEwyOC45MjA4NzUsMjkuMzIwMTIgWiBNMTguOTk3Mzc1LDI5LjMyMDEyIEwxNi4yNDYyNzUsMjkuMzIwMTIgTDE1LjQ2MDI3NSwyNi42NjczMiBMMTQuNTc2MDc1LDI5LjMyMDEyIEwxMS44MjQ5NzUsMjkuMzIwMTIgTDE0LjA4NDc3NSwzMC44OTIxMiBMMTMuMjAwNDc1LDMzLjQ0NjcyIEwxNS40NjAyNzUsMzEuODc0NjIgTDE3LjYyMTg3NSwzMy40NDY3MiBMMTYuNzM3NTc1LDMwLjg5MjEyIEwxOC45OTczNzUsMjkuMzIwMTIgWiBNMjIuNTM0NDc1LDM3LjY3MTUyIEwyMS43NDg0NzUsMzUuMTE2OTIgTDIwLjg2NDE3NSwzNy42NzE1MiBMMTguMjExMzc1LDM3LjY3MTUyIEwyMC4zNzI4NzUsMzkuMjQzNTIgTDE5LjU4Njg3NSw0MS44OTYzMiBMMjEuNzQ4NDc1LDQwLjMyNDMyIEwyMy45MDk5NzUsNDEuODk2MzIgTDIzLjEyMzk3NSwzOS4yNDM1MiBMMjUuMjg1NDc1LDM3LjY3MTUyIEwyMi41MzQ0NzUsMzcuNjcxNTIgWiBNMTQuMzc5NTc1LDIwLjc3MjEyIEMxNC40Nzc3NzUsMjAuOTY4NjIgMTQuNTc2MDc1LDIxLjA2NjkyIDE0Ljc3MjU3NSwyMS4wNjY5MiBMMTYuMTQ4MDc1LDIxLjA2NjkyIEMxNi4zNDQ1NzUsMjEuMDY2OTIgMTYuNDQyODc1LDIwLjk2ODYyIDE2LjU0MTA3NSwyMC43NzIxMiBMMTguOTk3Mzc1LDE1LjA3MzUyIEwxOS4wOTU2NzUsMTUuMDczNTIgTDE5LjA5NTY3NSwyMi42Mzg5MiBDMTkuMDk1Njc1LDIyLjczNzIyIDE5LjE5Mzg3NSwyMi44MzU0MiAxOS4yOTIxNzUsMjIuODM1NDIgTDIxLjU1MTk3NSwyMi44MzU0MiBDMjEuNjUwMTc1LDIyLjgzNTQyIDIxLjc0ODQ3NSwyMi43MzcyMiAyMS43NDg0NzUsMjIuNjM4OTIgTDIxLjc0ODQ3NSw5LjU3MTQyIEMyMS43NDg0NzUsOS40NzMyMiAyMS42NTAxNzUsOS4zNzQ5MiAyMS41NTE5NzUsOS4zNzQ5MiBMMTkuMTkzODc1LDkuMzc0OTIgQzE4Ljk5NzM3NSw5LjM3NDkyIDE4Ljg5OTE3NSw5LjQ3MzIyIDE4Ljg5OTE3NSw5LjU3MTQyIEwxNS41NTg1NzUsMTcuMjM1MTIgTDE1LjQ2MDI3NSwxNy4yMzUxMiBMMTIuMDIxNDc1LDkuNTcxNDIgQzExLjkyMzI3NSw5LjQ3MzIyIDExLjgyNDk3NSw5LjM3NDkyIDExLjcyNjc3NSw5LjM3NDkyIEw5LjM2ODY4NSw5LjM3NDkyIEM5LjI3MDQzNSw5LjM3NDkyIDkuMTcyMTg1LDkuNDczMjIgOS4xNzIxODUsOS41NzE0MiBMOS4xNzIxODUsMjIuNjM4OTIgQzkuMTcyMTg1LDIyLjczNzIyIDkuMjcwNDM1LDIyLjgzNTQyIDkuMzY4Njg1LDIyLjgzNTQyIEwxMS42Mjg0NzUsMjIuODM1NDIgQzExLjcyNjc3NSwyMi44MzU0MiAxMS44MjQ5NzUsMjIuNzM3MjIgMTEuODI0OTc1LDIyLjYzODkyIEwxMS44MjQ5NzUsMTUuMDczNTIgTDExLjkyMzI3NSwxNS4wNzM1MiBMMTQuMzc5NTc1LDIwLjc3MjEyIFogTTM5LjkyNTA3NSwxNC43Nzg4MiBMMzkuMjM3Mjc1LDE0LjY4MDUyIEMzNy42NjUyNzUsMTQuNDg0MDIgMzcuMTczOTc1LDEzLjk5MjgyIDM3LjE3Mzk3NSwxMy4yMDY3MiBDMzcuMTczOTc1LDEyLjMyMjUyIDM3Ljc2MzQ3NSwxMS43MzMwMiAzOC45NDI1NzUsMTEuNzMzMDIgQzQwLjAyMzI3NSwxMS43MzMwMiA0MS4wMDU4NzUsMTIuMTI2MDIgNDIuMDg2NTc1LDEyLjcxNTUyIEM0Mi4xODQ4NzUsMTIuODEzNzIgNDIuMjgzMDc1LDEyLjcxNTUyIDQyLjM4MTM3NSwxMi42MTcyMiBMNDMuNTYwMzc1LDEwLjg0ODcyIEM0My42NTg2NzUsMTAuNzUwNDIgNDMuNjU4Njc1LDEwLjY1MjIyIDQzLjU2MDM3NSwxMC41NTM5MiBDNDIuNDc5NTc1LDkuNjY5NzIgNDAuODA5Mjc1LDkuMTc4NDIgMzguOTQyNTc1LDkuMTc4NDIgQzM1Ljk5NDk3NSw5LjE3ODQyIDM0LjEyODE3NSwxMC44NDg3MiAzNC4xMjgxNzUsMTMuMzA1MDIgQzM0LjEyODE3NSwxNS42NjMwMiAzNS43MDAxNzUsMTYuOTQwMzIgMzguMzUyOTc1LDE3LjMzMzMyIEwzOS4wNDA3NzUsMTcuNDMxNjIgQzQwLjYxMjc3NSwxNy42MjgxMiA0MS4xMDQwNzUsMTguMTE5MzIgNDEuMTA0MDc1LDE4LjkwNTQyIEM0MS4xMDQwNzUsMTkuODg3OTIgNDAuMzE4MDc1LDIwLjQ3NzQyIDM4Ljk0MjU3NSwyMC40Nzc0MiBDMzcuNTY2OTc1LDIwLjQ3NzQyIDM2LjI4OTc3NSwxOS43ODk2MiAzNS40MDU0NzUsMTkuMTAxOTIgQzM1LjMwNzE3NSwxOS4wMDM2MiAzNS4yMDg5NzUsMTkuMDAzNjIgMzUuMTEwNjc1LDE5LjEwMTkyIEwzMy42MzY5NzUsMjAuODcwNDIgQzMzLjUzODY3NSwyMC45Njg2MiAzMy41Mzg2NzUsMjEuMTY1MjIgMzMuNjM2OTc1LDIxLjE2NTIyIEMzNC43MTc2NzUsMjIuMTQ3NzIgMzYuNjgyNzc1LDIzLjAzMTkyIDM4Ljg0NDI3NSwyMy4wMzE5MiBDNDIuMjgzMDc1LDIzLjAzMTkyIDQ0LjE0OTg3NSwyMS4yNjM0MiA0NC4xNDk4NzUsMTguODA3MTIgQzQ0LjE0OTg3NSwxNi4zNTA4MiA0Mi42NzYwNzUsMTUuMTcxODIgMzkuOTI1MDc1LDE0Ljc3ODgyIFogTTMyLjQ1Nzg3NSwyMC4yODA5MiBMMjYuNTYyNzc1LDIwLjI4MDkyIEMyNi40NjQ1NzUsMjAuMjgwOTIgMjYuNDY0NTc1LDIwLjI4MDkyIDI2LjQ2NDU3NSwyMC4xODI2MiBMMjYuNDY0NTc1LDkuNjY5NzIgQzI2LjQ2NDU3NSw5LjU3MTQyIDI2LjM2NjI3NSw5LjQ3MzIyIDI2LjI2ODA3NSw5LjQ3MzIyIEwyMy43MTM0NzUsOS40NzMyMiBDMjMuNjE1MTc1LDkuNDczMjIgMjMuNTE2OTc1LDkuNTcxNDIgMjMuNTE2OTc1LDkuNjY5NzIgTDIzLjUxNjk3NSwyMi43MzcyMiBDMjMuNTE2OTc1LDIyLjgzNTQyIDIzLjYxNTE3NSwyMi45MzM3MiAyMy43MTM0NzUsMjIuOTMzNzIgTDMyLjQ1Nzg3NSwyMi45MzM3MiBDMzIuNTU2MTc1LDIyLjkzMzcyIDMyLjY1NDM3NSwyMi44MzU0MiAzMi42NTQzNzUsMjIuNzM3MjIgTDMyLjY1NDM3NSwyMC41NzU2MiBDMzIuNjU0Mzc1LDIwLjM3OTEyIDMyLjU1NjE3NSwyMC4yODA5MiAzMi40NTc4NzUsMjAuMjgwOTIgWiBNNzQuNzk2OTc1LDEuNzE3MTIgTDc0Ljc5Njk3NSwwIEwwLDAgTDAsMS43MTcxMiBDMCwxLjcxNzEyIDAsMzAuMTU3MTIgMCwzMC4yNjQ0MiBDMCwzNi4wNTk3MiAwLjk2MDMwNSw0MS42NDA0MiAyLjc3NDI0NSw0Ny4xMTM4MiBDNC41ODgwOTUsNTIuMzcyNDIgNi41ODYyOTUsNTYuNDk3NTIgOS44OTM5NzUsNjAuODk3NzIgQzEwLjAwMDY3NSw2MS4wMDUwMiAxMC40NDk4NzUsNjEuNTc3NDIgMTAuNTU2NTc1LDYxLjY4NDgyIEwwLjY1MTMxMSw3MS42ODUwMiBMMy44NDM4NzUsNzUuMTAxMTIgTDEzLjM1OTM3NSw2NS4yNDkyMiBDMTYuMTMzNTc1LDY4LjM2MTUyIDE4Ljc3OTI3NSw3MC41MDk3MiAyMi4wODY5NzUsNzIuODcwNzIgQzI2LjU2ODM3NSw3Ni4wOTAzMiAzMS41ODMzNzUsNzguNDUxNDIgMzYuOTE4Mzc1LDgwLjA2MTIyIEwzNy4zNDUxNzUsODAuMTY4NTIgTDM3Ljc3MTk3NSw4MC4wNjEyMiBDNDMuMDAwMjc1LDc4LjQ1MTQyIDQ4LjAxNTI3NSw3Ni4wOTAzMiA1Mi42MDMzNzUsNzIuODcwNzIgQzU3LjA4NDc3NSw2OS43NTg0MiA2MS4wMzI1NzUsNjUuODk0OTIgNjQuMzQwMzc1LDYxLjYwMjEyIEM2Ny42NDgwNzUsNTcuMjAxOTIgNzAuMjA4ODc1LDUyLjI2NTEyIDcyLjAyMjc3NSw0Ny4xMTM4MiBDNzMuODM2Njc1LDQxLjc0NzcyIDc0Ljc5Njk3NSwzNi4wNTk3MiA3NC43OTY5NzUsMzAuMjY0NDIgQzc0Ljc5Njk3NSwzMC4xNTcxMiA3NC43OTY5NzUsMS43MTcxMiA3NC43OTY5NzUsMS43MTcxMiBaIE0xNS4wNjcyNzUsNTcuMzY1NDIgQzE1LjA2NzI3NSw1Ny4zNjU0MiAxNS4wNjcyNzUsNTcuMzY1NDIgMTUuMDY3Mjc1LDU3LjM2NTQyIEMxMi4xMTk3NzUsNTMuNTY2ODIgOS45NTgxNzUsNDkuMzc4NzIgOC4zODYxNjUsNDQuOTk1ODIgQzYuODE0MTM1LDQwLjQxNzkyIDYuMDI4MTE1LDM1LjY0NTQyIDYuMDI4MTE1LDMwLjY3ODEyIEM2LjAyODExNSwzMC41ODA2MiA2LjAyODExNSwxMS43ODI2MiA2LjAyODExNSw2LjIzMDg3IEw2Ni41NTEzNzUsNi4yMzA4NyBMMTUuMDY3Mjc1LDU3LjM2NTQyIFogTTY2LjM1NDg3NSw0NS43NjI4MiBDNjQuNzgyNzc1LDUwLjIxMzkyIDYyLjExODg3NSw1NC4zNTI4MiA1OS4yNjk1NzUsNTguMTI2NjIgQzU2LjQyMDI3NSw2MS44MDM1MiA1My41ODIwNzUsNjQuOTIxNzIgNDkuNjUxOTc1LDY3LjYzMTAyIEM0NS45MTg0NzUsNzAuMjQzNjIgNDEuNzkxODc1LDcyLjE3ODgyIDM3LjM3MDQ3NSw3My41MzM1MiBDMzIuOTQ5MTc1LDcyLjE3ODgyIDI4LjgyMjU3NSw3MC4yNDM2MiAyNS4wODg5NzUsNjcuNjMxMDIgQzIyLjE0MTQ3NSw2NS41OTkwMiAyMC4wNTQ3NzUsNjMuNjI5ODIgMTcuNjk2Nzc1LDYwLjkyMDUyIEw2OC42ODY1NzUsMTAuMTgxNzIgQzY4LjY4NjU3NSwxNy4yNDUzMiA2OC43MTI4NzUsMzEuNTM4ODIgNjguNzEyODc1LDMxLjYzNTYyIEM2OC44MTExNzUsMzYuMzc2OTIgNjguMDI1MTc1LDQxLjIxNTAyIDY2LjM1NDg3NSw0NS43NjI4MiBaIiBpZD0iU2hhcGUiPjwvcGF0aD4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "bold",
						},
						defaultImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPlNpZGViYXIgQ29yZSBEZXN0aW5hdGlvbiBTVkcgQXNzZXRzL1JlZ3VsYXIvbWxzLmNyZXN0LnJlZ3VsYXI8L3RpdGxlPgogICAgPGcgaWQ9IlNpZGViYXItQ29yZS1EZXN0aW5hdGlvbi1TVkctQXNzZXRzL1JlZ3VsYXIvbWxzLmNyZXN0IiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj4KICAgICAgICA8cmVjdCBpZD0iQm91bmRpbmctQm94IiB4PSIwIiB5PSIwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PC9yZWN0PgogICAgICAgIDxnIGlkPSJtbHMuY3Jlc3QiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzLjk0MTMsIDE0KSIgZmlsbD0iI0ZGRkZGRiIgZmlsbC1ydWxlPSJub256ZXJvIj4KICAgICAgICAgICAgPHBhdGggZD0iTTI3LjY3MywyNy45ODMzNyBMMjYuNzg4OCwyNS4zMzA1NyBMMjYuMDAyOCwyNy45ODMzNyBMMjMuMjUxNywyNy45ODMzNyBMMjUuNDEzMiwyOS41NTUzNyBMMjQuNjI3MiwzMi4xMDk4NyBMMjYuNzg4OCwzMC41Mzc4NyBMMjkuMDQ4NiwzMi4xMDk4NyBMMjguMTY0MywyOS41NTUzNyBMMzAuMzI1OCwyNy45ODMzNyBMMjcuNjczLDI3Ljk4MzM3IFogTTE3Ljc0OTYsMjcuOTgzMzcgTDE0Ljk5ODUsMjcuOTgzMzcgTDE0LjIxMjUsMjUuMzMwNTcgTDEzLjMyODIsMjcuOTgzMzcgTDEwLjU3NzIsMjcuOTgzMzcgTDEyLjgzNywyOS41NTUzNyBMMTEuOTUyNywzMi4xMDk4NyBMMTQuMjEyNSwzMC41Mzc4NyBMMTYuMzc0MSwzMi4xMDk4NyBMMTUuNDg5OCwyOS41NTUzNyBMMTcuNzQ5NiwyNy45ODMzNyBaIE0yMS4yODY3LDM2LjMzNDc3IEwyMC41MDA2LDMzLjc4MDE3IEwxOS42MTY0LDM2LjMzNDc3IEwxNi45NjM2LDM2LjMzNDc3IEwxOS4xMjUxLDM3LjkwNjc3IEwxOC4zMzkxLDQwLjU1OTU3IEwyMC41MDA2LDM4Ljk4NzU3IEwyMi42NjIyLDQwLjU1OTU3IEwyMS44NzYyLDM3LjkwNjc3IEwyNC4wMzc3LDM2LjMzNDc3IEwyMS4yODY3LDM2LjMzNDc3IFogTTEzLjEzMTcsMTkuNDM1MzcgQzEzLjIzLDE5LjYzMTg3IDEzLjMyODIsMTkuNzMwMTcgMTMuNTI0OCwxOS43MzAxNyBMMTQuOTAwMywxOS43MzAxNyBDMTUuMDk2OCwxOS43MzAxNyAxNS4xOTUsMTkuNjMxODcgMTUuMjkzMywxOS40MzUzNyBMMTcuNzQ5NiwxMy43MzY3NyBMMTcuODQ3OCwxMy43MzY3NyBMMTcuODQ3OCwyMS4zMDIxNyBDMTcuODQ3OCwyMS40MDA0NyAxNy45NDYxLDIxLjQ5ODY3IDE4LjA0NDMsMjEuNDk4NjcgTDIwLjMwNDEsMjEuNDk4NjcgQzIwLjQwMjQsMjEuNDk4NjcgMjAuNTAwNiwyMS40MDA0NyAyMC41MDA2LDIxLjMwMjE3IEwyMC41MDA2LDguMjM0NjggQzIwLjUwMDYsOC4xMzY0MyAyMC40MDI0LDguMDM4MTggMjAuMzA0MSw4LjAzODE4IEwxNy45NDYxLDguMDM4MTggQzE3Ljc0OTYsOC4wMzgxOCAxNy42NTEzLDguMTM2NDMgMTcuNjUxMyw4LjIzNDY4IEwxNC4zMTA4LDE1Ljg5ODM3IEwxNC4yMTI1LDE1Ljg5ODM3IEwxMC43NzM3LDguMjM0NjggQzEwLjY3NTQsOC4xMzY0MyAxMC41NzcyLDguMDM4MTggMTAuNDc4OSw4LjAzODE4IEw4LjEyMDg5LDguMDM4MTggQzguMDIyNjQsOC4wMzgxOCA3LjkyNDM5LDguMTM2NDMgNy45MjQzOSw4LjIzNDY4IEw3LjkyNDM5LDIxLjMwMjE3IEM3LjkyNDM5LDIxLjQwMDQ3IDguMDIyNjQsMjEuNDk4NjcgOC4xMjA4OSwyMS40OTg2NyBMMTAuMzgwNywyMS40OTg2NyBDMTAuNDc4OSwyMS40OTg2NyAxMC41NzcyLDIxLjQwMDQ3IDEwLjU3NzIsMjEuMzAyMTcgTDEwLjU3NzIsMTMuNzM2NzcgTDEwLjY3NTQsMTMuNzM2NzcgTDEzLjEzMTcsMTkuNDM1MzcgWiBNMzguNjc3MywxMy40NDIwNyBMMzcuOTg5NSwxMy4zNDM3NyBDMzYuNDE3NSwxMy4xNDcyNyAzNS45MjYyLDEyLjY1NjA3IDM1LjkyNjIsMTEuODY5OTcgQzM1LjkyNjIsMTAuOTg1NzcgMzYuNTE1NywxMC4zOTYyNyAzNy42OTQ3LDEwLjM5NjI3IEMzOC43NzU1LDEwLjM5NjI3IDM5Ljc1OCwxMC43ODkyNyA0MC44Mzg4LDExLjM3ODc3IEM0MC45MzcxLDExLjQ3Njk3IDQxLjAzNTMsMTEuMzc4NzcgNDEuMTMzNiwxMS4yODA0NyBMNDIuMzEyNiw5LjUxMTk3IEM0Mi40MTA4LDkuNDEzNjcgNDIuNDEwOCw5LjMxNTQ3IDQyLjMxMjYsOS4yMTcxNyBDNDEuMjMxOCw4LjMzMjk3IDM5LjU2MTUsNy44NDE2NyAzNy42OTQ3LDcuODQxNjcgQzM0Ljc0NzIsNy44NDE2NyAzMi44ODA0LDkuNTExOTcgMzIuODgwNCwxMS45NjgyNyBDMzIuODgwNCwxNC4zMjYyNyAzNC40NTI0LDE1LjYwMzU3IDM3LjEwNTIsMTUuOTk2NTcgTDM3Ljc5MywxNi4wOTQ4NyBDMzkuMzY1LDE2LjI5MTM3IDM5Ljg1NjMsMTYuNzgyNTcgMzkuODU2MywxNy41Njg2NyBDMzkuODU2MywxOC41NTExNyAzOS4wNzAzLDE5LjE0MDY3IDM3LjY5NDcsMTkuMTQwNjcgQzM2LjMxOTIsMTkuMTQwNjcgMzUuMDQxOSwxOC40NTI4NyAzNC4xNTc3LDE3Ljc2NTE3IEMzNC4wNTk0LDE3LjY2Njg3IDMzLjk2MTIsMTcuNjY2ODcgMzMuODYyOSwxNy43NjUxNyBMMzIuMzg5MSwxOS41MzM2NyBDMzIuMjkwOSwxOS42MzE4NyAzMi4yOTA5LDE5LjgyODM3IDMyLjM4OTEsMTkuODI4MzcgQzMzLjQ2OTksMjAuODEwOTcgMzUuNDM0OSwyMS42OTUxNyAzNy41OTY1LDIxLjY5NTE3IEM0MS4wMzUzLDIxLjY5NTE3IDQyLjkwMjEsMTkuOTI2NjcgNDIuOTAyMSwxNy40NzAzNyBDNDIuOTAyMSwxNS4wMTQwNyA0MS40MjgzLDEzLjgzNTA3IDM4LjY3NzMsMTMuNDQyMDcgWiBNMzEuMjEwMSwxOC45NDQxNyBMMjUuMzE1LDE4Ljk0NDE3IEMyNS4yMTY3LDE4Ljk0NDE3IDI1LjIxNjcsMTguOTQ0MTcgMjUuMjE2NywxOC44NDU4NyBMMjUuMjE2Nyw4LjMzMjk3IEMyNS4yMTY3LDguMjM0NjggMjUuMTE4NSw4LjEzNjQzIDI1LjAyMDIsOC4xMzY0MyBMMjIuNDY1Nyw4LjEzNjQzIEMyMi4zNjc0LDguMTM2NDMgMjIuMjY5Miw4LjIzNDY4IDIyLjI2OTIsOC4zMzI5NyBMMjIuMjY5MiwyMS40MDA0NyBDMjIuMjY5MiwyMS40OTg2NyAyMi4zNjc0LDIxLjU5Njk3IDIyLjQ2NTcsMjEuNTk2OTcgTDMxLjIxMDEsMjEuNTk2OTcgQzMxLjMwODQsMjEuNTk2OTcgMzEuNDA2NiwyMS40OTg2NyAzMS40MDY2LDIxLjQwMDQ3IEwzMS40MDY2LDE5LjIzODg3IEMzMS40MDY2LDE5LjA0MjM3IDMxLjMwODQsMTguOTQ0MTcgMzEuMjEwMSwxOC45NDQxNyBaIE03Mi4xMTc0LDEuNjU0NjQgTDcyLjExNzQsMCBMMCwwIEwwLDEuNjU0NjQgQzAsMS42NTQ2NCAwLDI5LjA1OTc3IDAsMjkuMTYzMTcgQzAsMzQuNzQ3NjcgMC45MjU5MDMsNDAuMTI1MzcgMi42NzQ4NSw0NS4zOTk1NyBDNC40MjM3Myw1MC40NjY4NyA2Ljg5Mjg0LDU1LjEyMDU3IDEwLjA4Miw1OS4zNjA2NyBDMTAuMTg0OSw1OS40NjQwNyAxMC4yODc4LDU5LjY3MDg3IDEwLjM5MDcsNTkuNzc0MzcgTDAuOTI1OTAzLDY5LjI4ODU3IEwzLjQ4NTcxLDcyLjA0ODU3IEwxMi43MzAyLDYyLjYwMzI3IEMxNS40MDUsNjUuNjAyMjcgMTguMTA2NSw2Ny45NDQxNyAyMS4yOTU3LDcwLjIxOTI3IEMyNS42MTY2LDczLjMyMTc3IDMwLjQ1MTksNzUuNTk2ODcgMzUuNTk1Nyw3Ny4xNDgxNyBMMzYuMDA3Miw3Ny4yNTE1NyBMMzYuNDE4OCw3Ny4xNDgxNyBDNDEuNDU5OCw3NS41OTY4NyA0Ni4yOTUxLDczLjMyMTc3IDUwLjcxODgsNzAuMjE5MjcgQzU1LjAzOTcsNjcuMjIwMjcgNTguODQ2MSw2My40OTcyNyA2Mi4wMzU0LDU5LjM2MDY3IEM2NS4yMjQ1LDU1LjEyMDU3IDY3LjY5MzYsNTAuMzYzNDcgNjkuNDQyNSw0NS4zOTk1NyBDNzEuMTkxNSw0MC4yMjg3NyA3Mi4xMTc0LDM0Ljc0NzY3IDcyLjExNzQsMjkuMTYzMTcgQzcyLjExNzQsMjkuMDU5NzcgNzIuMTE3NCwxLjY1NDY0IDcyLjExNzQsMS42NTQ2NCBaIE0xMy44MTk1LDU2LjA3NDU3IEMxMy44MTk1LDU2LjA3NDU3IDEzLjgxOTUsNTYuMDc0NTcgMTMuODE5NSw1Ni4wNzQ1NyBDMTAuODcxOSw1Mi4yNzI1NyA4LjcxMDQsNDguMDgwNjcgNy4xMzgzNyw0My42OTM4NyBDNS41NjYzNCwzOS4xMTE4NyA0Ljc4MDMyLDM0LjMzNTA3IDQuNzgwMzIsMjkuMzYzMjcgQzQuNzgwMzIsMjkuMjY1NzcgNC43ODAzMiwxMC40NTA4NyA0Ljc4MDMyLDQuODk0MTEgTDY1LjMwMzYsNC44OTQxMSBMMTMuODE5NSw1Ni4wNzQ1NyBaIE02NS4xMDcxLDQ0LjM4MjE3IEM2My41MzUsNDguODQwMzcgNjAuOTIyNiw1Mi45Nzc5NyA1OC4wNzMzLDU2Ljc1NzY3IEM1NS4yMjQsNjAuNDQwNDcgNTIuMzM0Myw2My41NzEzNyA0OC40MDQyLDY2LjI4NDk3IEM0NC42NzA2LDY4LjkwMTY3IDQwLjU0NDEsNzAuODM5OTcgMzYuMTIyNyw3Mi4xOTY3NyBDMzEuNzAxNCw3MC44Mzk5NyAyNy41NzQ4LDY4LjkwMTY3IDIzLjg0MTIsNjYuMjg0OTcgQzIwLjg5MzcsNjQuMjQ5NzcgMTguNDk1NCw2MS45Mjc1NyAxNi4xMzczLDU5LjIxMzk3IEw2Ny40NjUxLDguMTM2MTMgQzY3LjQ2NTEsMTUuMjEwODcgNjcuNDY1MSwzMC4xMzU3NyA2Ny40NjUxLDMwLjIzMjY3IEM2Ny41NjM0LDM0Ljk4MTQ3IDY2Ljc3NzMsMzkuODI3MTcgNjUuMTA3MSw0NC4zODIxNyBaIiBpZD0iU2hhcGUiPjwvcGF0aD4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "regular",
						},
						mediumImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPlNpZGViYXIgQ29yZSBEZXN0aW5hdGlvbiBTVkcgQXNzZXRzL01lZGl1bS9tbHMuY3Jlc3QubWVkaXVtPC90aXRsZT4KICAgIDxnIGlkPSJTaWRlYmFyLUNvcmUtRGVzdGluYXRpb24tU1ZHLUFzc2V0cy9NZWRpdW0vbWxzLmNyZXN0IiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj4KICAgICAgICA8cmVjdCBpZD0iQm91bmRpbmctQm94IiB4PSIwIiB5PSIwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PC9yZWN0PgogICAgICAgIDxnIGlkPSJtbHMuY3Jlc3QiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzLjQ1OSwgMTMuOCkiIGZpbGw9IiNGRkZGRkYiIGZpbGwtcnVsZT0ibm9uemVybyI+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yOC4xMjIyLDI4LjQ2NDU3IEwyNy4yMzgsMjUuODExNzcgTDI2LjQ1MiwyOC40NjQ1NyBMMjMuNzAwOSwyOC40NjQ1NyBMMjUuODYyNCwzMC4wMzY1NyBMMjUuMDc2NCwzMi41OTExNyBMMjcuMjM4LDMxLjAxOTA3IEwyOS40OTc4LDMyLjU5MTE3IEwyOC42MTM1LDMwLjAzNjU3IEwzMC43NzUsMjguNDY0NTcgTDI4LjEyMjIsMjguNDY0NTcgWiBNMTguMTk4OCwyOC40NjQ1NyBMMTUuNDQ3NywyOC40NjQ1NyBMMTQuNjYxNywyNS44MTE3NyBMMTMuNzc3NSwyOC40NjQ1NyBMMTEuMDI2NCwyOC40NjQ1NyBMMTMuMjg2MiwzMC4wMzY1NyBMMTIuNDAxOSwzMi41OTExNyBMMTQuNjYxNywzMS4wMTkwNyBMMTYuODIzMywzMi41OTExNyBMMTUuOTM5LDMwLjAzNjU3IEwxOC4xOTg4LDI4LjQ2NDU3IFogTTIxLjczNTksMzYuODE1OTcgTDIwLjk0OTgsMzQuMjYxNDcgTDIwLjA2NTYsMzYuODE1OTcgTDE3LjQxMjgsMzYuODE1OTcgTDE5LjU3NDMsMzguMzg3OTcgTDE4Ljc4ODMsNDEuMDQwODcgTDIwLjk0OTgsMzkuNDY4NzcgTDIzLjExMTQsNDEuMDQwODcgTDIyLjMyNTQsMzguMzg3OTcgTDI0LjQ4NjksMzYuODE1OTcgTDIxLjczNTksMzYuODE1OTcgWiBNMTMuNTgwOSwxOS45MTY2NyBDMTMuNjc5MiwyMC4xMTMxNyAxMy43Nzc1LDIwLjIxMTM3IDEzLjk3NCwyMC4yMTEzNyBMMTUuMzQ5NSwyMC4yMTEzNyBDMTUuNTQ2LDIwLjIxMTM3IDE1LjY0NDIsMjAuMTEzMTcgMTUuNzQyNSwxOS45MTY2NyBMMTguMTk4OCwxNC4yMTgwNyBMMTguMjk3LDE0LjIxODA3IEwxOC4yOTcsMjEuNzgzNDcgQzE4LjI5NywyMS44ODE2NyAxOC4zOTUzLDIxLjk3OTk3IDE4LjQ5MzUsMjEuOTc5OTcgTDIwLjc1MzMsMjEuOTc5OTcgQzIwLjg1MTYsMjEuOTc5OTcgMjAuOTQ5OCwyMS44ODE2NyAyMC45NDk4LDIxLjc4MzQ3IEwyMC45NDk4LDguNzE1ODcgQzIwLjk0OTgsOC42MTc2NyAyMC44NTE2LDguNTE5MzcgMjAuNzUzMyw4LjUxOTM3IEwxOC4zOTUzLDguNTE5MzcgQzE4LjE5ODgsOC41MTkzNyAxOC4xMDA1LDguNjE3NjcgMTguMTAwNSw4LjcxNTg3IEwxNC43NiwxNi4zNzk1NyBMMTQuNjYxNywxNi4zNzk1NyBMMTEuMjIyOSw4LjcxNTg3IEMxMS4xMjQ2LDguNjE3NjcgMTEuMDI2NCw4LjUxOTM3IDEwLjkyODEsOC41MTkzNyBMOC41NzAxLDguNTE5MzcgQzguNDcxODQsOC41MTkzNyA4LjM3MzU5LDguNjE3NjcgOC4zNzM1OSw4LjcxNTg3IEw4LjM3MzU5LDIxLjc4MzQ3IEM4LjM3MzU5LDIxLjg4MTY3IDguNDcxODQsMjEuOTc5OTcgOC41NzAxLDIxLjk3OTk3IEwxMC44Mjk5LDIxLjk3OTk3IEMxMC45MjgxLDIxLjk3OTk3IDExLjAyNjQsMjEuODgxNjcgMTEuMDI2NCwyMS43ODM0NyBMMTEuMDI2NCwxNC4yMTgwNyBMMTEuMTI0NiwxNC4yMTgwNyBMMTMuNTgwOSwxOS45MTY2NyBaIE0zOS4xMjY1LDEzLjkyMzI3IEwzOC40Mzg3LDEzLjgyNDk3IEMzNi44NjY3LDEzLjYyODQ3IDM2LjM3NTQsMTMuMTM3MjcgMzYuMzc1NCwxMi4zNTEyNyBDMzYuMzc1NCwxMS40NjY5NyAzNi45NjQ5LDEwLjg3NzQ3IDM4LjE0MzksMTAuODc3NDcgQzM5LjIyNDcsMTAuODc3NDcgNDAuMjA3MiwxMS4yNzA0NyA0MS4yODgsMTEuODU5OTcgQzQxLjM4NjMsMTEuOTU4MjcgNDEuNDg0NSwxMS44NTk5NyA0MS41ODI4LDExLjc2MTc3IEw0Mi43NjE4LDkuOTkzMTcgQzQyLjg2LDkuODk0OTcgNDIuODYsOS43OTY2NyA0Mi43NjE4LDkuNjk4NDcgQzQxLjY4MSw4LjgxNDE3IDQwLjAxMDcsOC4zMjI4NyAzOC4xNDM5LDguMzIyODcgQzM1LjE5NjQsOC4zMjI4NyAzMy4zMjk2LDkuOTkzMTcgMzMuMzI5NiwxMi40NDk0NyBDMzMuMzI5NiwxNC44MDc1NyAzNC45MDE2LDE2LjA4NDc3IDM3LjU1NDQsMTYuNDc3ODcgTDM4LjI0MjIsMTYuNTc2MDcgQzM5LjgxNDIsMTYuNzcyNTcgNDAuMzA1NSwxNy4yNjM4NyA0MC4zMDU1LDE4LjA0OTg3IEM0MC4zMDU1LDE5LjAzMjM3IDM5LjUxOTUsMTkuNjIxODcgMzguMTQzOSwxOS42MjE4NyBDMzYuNzY4NCwxOS42MjE4NyAzNS40OTExLDE4LjkzNDE3IDM0LjYwNjksMTguMjQ2MzcgQzM0LjUwODYsMTguMTQ4MDcgMzQuNDEwNCwxOC4xNDgwNyAzNC4zMTIxLDE4LjI0NjM3IEwzMi44MzgzLDIwLjAxNDg3IEMzMi43NDAxLDIwLjExMzE3IDMyLjc0MDEsMjAuMzA5NjcgMzIuODM4MywyMC4zMDk2NyBDMzMuOTE5MSwyMS4yOTIxNyAzNS44ODQyLDIyLjE3NjQ3IDM4LjA0NTcsMjIuMTc2NDcgQzQxLjQ4NDUsMjIuMTc2NDcgNDMuMzUxMywyMC40MDc4NyA0My4zNTEzLDE3Ljk1MTU3IEM0My4zNTEzLDE1LjQ5NTI3IDQxLjg3NzUsMTQuMzE2MjcgMzkuMTI2NSwxMy45MjMyNyBaIE0zMS42NTkzLDE5LjQyNTM3IEwyNS43NjQyLDE5LjQyNTM3IEMyNS42NjU5LDE5LjQyNTM3IDI1LjY2NTksMTkuNDI1MzcgMjUuNjY1OSwxOS4zMjcxNyBMMjUuNjY1OSw4LjgxNDE3IEMyNS42NjU5LDguNzE1ODcgMjUuNTY3Nyw4LjYxNzY3IDI1LjQ2OTQsOC42MTc2NyBMMjIuOTE0OSw4LjYxNzY3IEMyMi44MTY2LDguNjE3NjcgMjIuNzE4NCw4LjcxNTg3IDIyLjcxODQsOC44MTQxNyBMMjIuNzE4NCwyMS44ODE2NyBDMjIuNzE4NCwyMS45Nzk5NyAyMi44MTY2LDIyLjA3ODE3IDIyLjkxNDksMjIuMDc4MTcgTDMxLjY1OTMsMjIuMDc4MTcgQzMxLjc1NzYsMjIuMDc4MTcgMzEuODU1OCwyMS45Nzk5NyAzMS44NTU4LDIxLjg4MTY3IEwzMS44NTU4LDE5LjcyMDE3IEMzMS44NTU4LDE5LjUyMzY3IDMxLjc1NzYsMTkuNDI1MzcgMzEuNjU5MywxOS40MjUzNyBaIE03My4wODIsMS42NzcxNCBMNzMuMDgyLDAgTDAsMCBMMCwxLjY3NzE0IEMwLDEuNjc3MTQgMCwyOS40NTQ4NyAwLDI5LjU1OTY3IEMwLDM1LjIxOTk3IDAuOTM4Mjg4LDQwLjY3MDc3IDIuNzEwNjMsNDYuMDE2NjcgQzQuNDgyOSw1MS4xNTI4NyA2Ljc4MjQ4LDU1LjYxNjI3IDEwLjAxNDMsNTkuOTEzOTcgQzEwLjExODYsNjAuMDE4NzcgMTAuMzQ2MSw2MC4zNTcyNyAxMC40NTA0LDYwLjQ2MjE3IEwwLjgyNzA1LDcwLjE1MTI3IEwzLjYxNDY1LDczLjE0NzQ3IEwxMi45NTY3LDYzLjU1NTc3IEMxNS42NjcyLDY2LjU5NTU3IDE4LjM0ODcsNjguODY3NzcgMjEuNTgwNiw3MS4xNzM3NyBDMjUuOTU5Miw3NC4zMTg0NyAzMC44NTkyLDc2LjYyNDU3IDM2LjA3MTksNzguMTk2ODcgTDM2LjQ4ODksNzguMzAxNjcgTDM2LjkwNiw3OC4xOTY4NyBDNDIuMDE0Myw3Ni42MjQ1NyA0Ni45MTQzLDc0LjMxODQ3IDUxLjM5NzIsNzEuMTczNzcgQzU1Ljc3NTksNjguMTMzOTcgNTkuNjMzMyw2NC4zNjAzNyA2Mi44NjUyLDYwLjE2NzU3IEM2Ni4wOTcsNTUuODY5ODcgNjguNTk5MSw1MS4wNDgwNyA3MC4zNzE0LDQ2LjAxNjY3IEM3Mi4xNDM4LDQwLjc3NTU3IDczLjA4MiwzNS4yMTk5NyA3My4wODIsMjkuNTU5NjcgQzczLjA4MiwyOS40NTQ4NyA3My4wODIsMS42NzcxNCA3My4wODIsMS42NzcxNCBaIE0xNC4yNjg3LDU2LjUzOTI3IEMxNC4yNjg3LDU2LjUzOTI3IDE0LjI2ODcsNTYuNTM5MjcgMTQuMjY4Nyw1Ni41MzkyNyBDMTEuMzIxMiw1Mi43Mzg1NyA5LjE1OTYxLDQ4LjU0Nzk3IDcuNTg3NTgsNDQuMTYyNTcgQzYuMDE1NTQsMzkuNTgyMDcgNS4yMjk1MywzNC44MDY4NyA1LjIyOTUzLDI5LjgzNjY3IEM1LjIyOTUzLDI5LjczOTE3IDUuMjI5NTMsMTAuOTMwMjcgNS4yMjk1Myw1LjM3NTM1IEw2NS43NTI4LDUuMzc1MzUgTDE0LjI2ODcsNTYuNTM5MjcgWiBNNjUuNTU2Myw0NC44NzkyNyBDNjMuOTg0Miw0OS4zMzQ4NyA2MS4zNTMzLDUzLjQ3Mjk3IDU4LjUwNCw1Ny4yNTA0NyBDNTUuNjU0Nyw2MC45MzExNyA1Mi43ODM1LDY0LjA1NzQ3IDQ4Ljg1MzQsNjYuNzY5NTcgQzQ1LjExOTgsNjkuMzg0NzcgNDAuOTkzMyw3MS4zMjE5NyAzNi41NzE5LDcyLjY3Nzk3IEMzMi4xNTA2LDcxLjMyMTk3IDI4LjAyNCw2OS4zODQ3NyAyNC4yOTA0LDY2Ljc2OTU3IEMyMS4zNDI5LDY0LjczNTQ3IDE5LjA1NjgsNjIuNTQwMzcgMTYuNjk4Nyw1OS44MjgzNyBMNjcuOTA0OCw4Ljg3MjU3IEM2Ny45MDQ4LDE1Ljk0MzI3IDY3LjkxNDMsMzAuNjQwODcgNjcuOTE0MywzMC43Mzc3NyBDNjguMDEyNiwzNS40ODM4NyA2Ny4yMjY1LDQwLjMyNjg3IDY1LjU1NjMsNDQuODc5MjcgWiIgaWQ9IlNoYXBlIj48L3BhdGg+CiAgICAgICAgPC9nPgogICAgPC9nPgo8L3N2Zz4=",
							format: "embeddedSvg",
							weight: "medium",
						},
						regularImage: {
							embeddedData:
								"PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyB3aWR0aD0iMTAwcHgiIGhlaWdodD0iMTAwcHgiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPgogICAgPHRpdGxlPlNpZGViYXIgQ29yZSBEZXN0aW5hdGlvbiBTVkcgQXNzZXRzL1JlZ3VsYXIvbWxzLmNyZXN0LnJlZ3VsYXI8L3RpdGxlPgogICAgPGcgaWQ9IlNpZGViYXItQ29yZS1EZXN0aW5hdGlvbi1TVkctQXNzZXRzL1JlZ3VsYXIvbWxzLmNyZXN0IiBzdHJva2U9Im5vbmUiIHN0cm9rZS13aWR0aD0iMSIgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj4KICAgICAgICA8cmVjdCBpZD0iQm91bmRpbmctQm94IiB4PSIwIiB5PSIwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PC9yZWN0PgogICAgICAgIDxnIGlkPSJtbHMuY3Jlc3QiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzLjk0MTMsIDE0KSIgZmlsbD0iI0ZGRkZGRiIgZmlsbC1ydWxlPSJub256ZXJvIj4KICAgICAgICAgICAgPHBhdGggZD0iTTI3LjY3MywyNy45ODMzNyBMMjYuNzg4OCwyNS4zMzA1NyBMMjYuMDAyOCwyNy45ODMzNyBMMjMuMjUxNywyNy45ODMzNyBMMjUuNDEzMiwyOS41NTUzNyBMMjQuNjI3MiwzMi4xMDk4NyBMMjYuNzg4OCwzMC41Mzc4NyBMMjkuMDQ4NiwzMi4xMDk4NyBMMjguMTY0MywyOS41NTUzNyBMMzAuMzI1OCwyNy45ODMzNyBMMjcuNjczLDI3Ljk4MzM3IFogTTE3Ljc0OTYsMjcuOTgzMzcgTDE0Ljk5ODUsMjcuOTgzMzcgTDE0LjIxMjUsMjUuMzMwNTcgTDEzLjMyODIsMjcuOTgzMzcgTDEwLjU3NzIsMjcuOTgzMzcgTDEyLjgzNywyOS41NTUzNyBMMTEuOTUyNywzMi4xMDk4NyBMMTQuMjEyNSwzMC41Mzc4NyBMMTYuMzc0MSwzMi4xMDk4NyBMMTUuNDg5OCwyOS41NTUzNyBMMTcuNzQ5NiwyNy45ODMzNyBaIE0yMS4yODY3LDM2LjMzNDc3IEwyMC41MDA2LDMzLjc4MDE3IEwxOS42MTY0LDM2LjMzNDc3IEwxNi45NjM2LDM2LjMzNDc3IEwxOS4xMjUxLDM3LjkwNjc3IEwxOC4zMzkxLDQwLjU1OTU3IEwyMC41MDA2LDM4Ljk4NzU3IEwyMi42NjIyLDQwLjU1OTU3IEwyMS44NzYyLDM3LjkwNjc3IEwyNC4wMzc3LDM2LjMzNDc3IEwyMS4yODY3LDM2LjMzNDc3IFogTTEzLjEzMTcsMTkuNDM1MzcgQzEzLjIzLDE5LjYzMTg3IDEzLjMyODIsMTkuNzMwMTcgMTMuNTI0OCwxOS43MzAxNyBMMTQuOTAwMywxOS43MzAxNyBDMTUuMDk2OCwxOS43MzAxNyAxNS4xOTUsMTkuNjMxODcgMTUuMjkzMywxOS40MzUzNyBMMTcuNzQ5NiwxMy43MzY3NyBMMTcuODQ3OCwxMy43MzY3NyBMMTcuODQ3OCwyMS4zMDIxNyBDMTcuODQ3OCwyMS40MDA0NyAxNy45NDYxLDIxLjQ5ODY3IDE4LjA0NDMsMjEuNDk4NjcgTDIwLjMwNDEsMjEuNDk4NjcgQzIwLjQwMjQsMjEuNDk4NjcgMjAuNTAwNiwyMS40MDA0NyAyMC41MDA2LDIxLjMwMjE3IEwyMC41MDA2LDguMjM0NjggQzIwLjUwMDYsOC4xMzY0MyAyMC40MDI0LDguMDM4MTggMjAuMzA0MSw4LjAzODE4IEwxNy45NDYxLDguMDM4MTggQzE3Ljc0OTYsOC4wMzgxOCAxNy42NTEzLDguMTM2NDMgMTcuNjUxMyw4LjIzNDY4IEwxNC4zMTA4LDE1Ljg5ODM3IEwxNC4yMTI1LDE1Ljg5ODM3IEwxMC43NzM3LDguMjM0NjggQzEwLjY3NTQsOC4xMzY0MyAxMC41NzcyLDguMDM4MTggMTAuNDc4OSw4LjAzODE4IEw4LjEyMDg5LDguMDM4MTggQzguMDIyNjQsOC4wMzgxOCA3LjkyNDM5LDguMTM2NDMgNy45MjQzOSw4LjIzNDY4IEw3LjkyNDM5LDIxLjMwMjE3IEM3LjkyNDM5LDIxLjQwMDQ3IDguMDIyNjQsMjEuNDk4NjcgOC4xMjA4OSwyMS40OTg2NyBMMTAuMzgwNywyMS40OTg2NyBDMTAuNDc4OSwyMS40OTg2NyAxMC41NzcyLDIxLjQwMDQ3IDEwLjU3NzIsMjEuMzAyMTcgTDEwLjU3NzIsMTMuNzM2NzcgTDEwLjY3NTQsMTMuNzM2NzcgTDEzLjEzMTcsMTkuNDM1MzcgWiBNMzguNjc3MywxMy40NDIwNyBMMzcuOTg5NSwxMy4zNDM3NyBDMzYuNDE3NSwxMy4xNDcyNyAzNS45MjYyLDEyLjY1NjA3IDM1LjkyNjIsMTEuODY5OTcgQzM1LjkyNjIsMTAuOTg1NzcgMzYuNTE1NywxMC4zOTYyNyAzNy42OTQ3LDEwLjM5NjI3IEMzOC43NzU1LDEwLjM5NjI3IDM5Ljc1OCwxMC43ODkyNyA0MC44Mzg4LDExLjM3ODc3IEM0MC45MzcxLDExLjQ3Njk3IDQxLjAzNTMsMTEuMzc4NzcgNDEuMTMzNiwxMS4yODA0NyBMNDIuMzEyNiw5LjUxMTk3IEM0Mi40MTA4LDkuNDEzNjcgNDIuNDEwOCw5LjMxNTQ3IDQyLjMxMjYsOS4yMTcxNyBDNDEuMjMxOCw4LjMzMjk3IDM5LjU2MTUsNy44NDE2NyAzNy42OTQ3LDcuODQxNjcgQzM0Ljc0NzIsNy44NDE2NyAzMi44ODA0LDkuNTExOTcgMzIuODgwNCwxMS45NjgyNyBDMzIuODgwNCwxNC4zMjYyNyAzNC40NTI0LDE1LjYwMzU3IDM3LjEwNTIsMTUuOTk2NTcgTDM3Ljc5MywxNi4wOTQ4NyBDMzkuMzY1LDE2LjI5MTM3IDM5Ljg1NjMsMTYuNzgyNTcgMzkuODU2MywxNy41Njg2NyBDMzkuODU2MywxOC41NTExNyAzOS4wNzAzLDE5LjE0MDY3IDM3LjY5NDcsMTkuMTQwNjcgQzM2LjMxOTIsMTkuMTQwNjcgMzUuMDQxOSwxOC40NTI4NyAzNC4xNTc3LDE3Ljc2NTE3IEMzNC4wNTk0LDE3LjY2Njg3IDMzLjk2MTIsMTcuNjY2ODcgMzMuODYyOSwxNy43NjUxNyBMMzIuMzg5MSwxOS41MzM2NyBDMzIuMjkwOSwxOS42MzE4NyAzMi4yOTA5LDE5LjgyODM3IDMyLjM4OTEsMTkuODI4MzcgQzMzLjQ2OTksMjAuODEwOTcgMzUuNDM0OSwyMS42OTUxNyAzNy41OTY1LDIxLjY5NTE3IEM0MS4wMzUzLDIxLjY5NTE3IDQyLjkwMjEsMTkuOTI2NjcgNDIuOTAyMSwxNy40NzAzNyBDNDIuOTAyMSwxNS4wMTQwNyA0MS40MjgzLDEzLjgzNTA3IDM4LjY3NzMsMTMuNDQyMDcgWiBNMzEuMjEwMSwxOC45NDQxNyBMMjUuMzE1LDE4Ljk0NDE3IEMyNS4yMTY3LDE4Ljk0NDE3IDI1LjIxNjcsMTguOTQ0MTcgMjUuMjE2NywxOC44NDU4NyBMMjUuMjE2Nyw4LjMzMjk3IEMyNS4yMTY3LDguMjM0NjggMjUuMTE4NSw4LjEzNjQzIDI1LjAyMDIsOC4xMzY0MyBMMjIuNDY1Nyw4LjEzNjQzIEMyMi4zNjc0LDguMTM2NDMgMjIuMjY5Miw4LjIzNDY4IDIyLjI2OTIsOC4zMzI5NyBMMjIuMjY5MiwyMS40MDA0NyBDMjIuMjY5MiwyMS40OTg2NyAyMi4zNjc0LDIxLjU5Njk3IDIyLjQ2NTcsMjEuNTk2OTcgTDMxLjIxMDEsMjEuNTk2OTcgQzMxLjMwODQsMjEuNTk2OTcgMzEuNDA2NiwyMS40OTg2NyAzMS40MDY2LDIxLjQwMDQ3IEwzMS40MDY2LDE5LjIzODg3IEMzMS40MDY2LDE5LjA0MjM3IDMxLjMwODQsMTguOTQ0MTcgMzEuMjEwMSwxOC45NDQxNyBaIE03Mi4xMTc0LDEuNjU0NjQgTDcyLjExNzQsMCBMMCwwIEwwLDEuNjU0NjQgQzAsMS42NTQ2NCAwLDI5LjA1OTc3IDAsMjkuMTYzMTcgQzAsMzQuNzQ3NjcgMC45MjU5MDMsNDAuMTI1MzcgMi42NzQ4NSw0NS4zOTk1NyBDNC40MjM3Myw1MC40NjY4NyA2Ljg5Mjg0LDU1LjEyMDU3IDEwLjA4Miw1OS4zNjA2NyBDMTAuMTg0OSw1OS40NjQwNyAxMC4yODc4LDU5LjY3MDg3IDEwLjM5MDcsNTkuNzc0MzcgTDAuOTI1OTAzLDY5LjI4ODU3IEwzLjQ4NTcxLDcyLjA0ODU3IEwxMi43MzAyLDYyLjYwMzI3IEMxNS40MDUsNjUuNjAyMjcgMTguMTA2NSw2Ny45NDQxNyAyMS4yOTU3LDcwLjIxOTI3IEMyNS42MTY2LDczLjMyMTc3IDMwLjQ1MTksNzUuNTk2ODcgMzUuNTk1Nyw3Ny4xNDgxNyBMMzYuMDA3Miw3Ny4yNTE1NyBMMzYuNDE4OCw3Ny4xNDgxNyBDNDEuNDU5OCw3NS41OTY4NyA0Ni4yOTUxLDczLjMyMTc3IDUwLjcxODgsNzAuMjE5MjcgQzU1LjAzOTcsNjcuMjIwMjcgNTguODQ2MSw2My40OTcyNyA2Mi4wMzU0LDU5LjM2MDY3IEM2NS4yMjQ1LDU1LjEyMDU3IDY3LjY5MzYsNTAuMzYzNDcgNjkuNDQyNSw0NS4zOTk1NyBDNzEuMTkxNSw0MC4yMjg3NyA3Mi4xMTc0LDM0Ljc0NzY3IDcyLjExNzQsMjkuMTYzMTcgQzcyLjExNzQsMjkuMDU5NzcgNzIuMTE3NCwxLjY1NDY0IDcyLjExNzQsMS42NTQ2NCBaIE0xMy44MTk1LDU2LjA3NDU3IEMxMy44MTk1LDU2LjA3NDU3IDEzLjgxOTUsNTYuMDc0NTcgMTMuODE5NSw1Ni4wNzQ1NyBDMTAuODcxOSw1Mi4yNzI1NyA4LjcxMDQsNDguMDgwNjcgNy4xMzgzNyw0My42OTM4NyBDNS41NjYzNCwzOS4xMTE4NyA0Ljc4MDMyLDM0LjMzNTA3IDQuNzgwMzIsMjkuMzYzMjcgQzQuNzgwMzIsMjkuMjY1NzcgNC43ODAzMiwxMC40NTA4NyA0Ljc4MDMyLDQuODk0MTEgTDY1LjMwMzYsNC44OTQxMSBMMTMuODE5NSw1Ni4wNzQ1NyBaIE02NS4xMDcxLDQ0LjM4MjE3IEM2My41MzUsNDguODQwMzcgNjAuOTIyNiw1Mi45Nzc5NyA1OC4wNzMzLDU2Ljc1NzY3IEM1NS4yMjQsNjAuNDQwNDcgNTIuMzM0Myw2My41NzEzNyA0OC40MDQyLDY2LjI4NDk3IEM0NC42NzA2LDY4LjkwMTY3IDQwLjU0NDEsNzAuODM5OTcgMzYuMTIyNyw3Mi4xOTY3NyBDMzEuNzAxNCw3MC44Mzk5NyAyNy41NzQ4LDY4LjkwMTY3IDIzLjg0MTIsNjYuMjg0OTcgQzIwLjg5MzcsNjQuMjQ5NzcgMTguNDk1NCw2MS45Mjc1NyAxNi4xMzczLDU5LjIxMzk3IEw2Ny40NjUxLDguMTM2MTMgQzY3LjQ2NTEsMTUuMjEwODcgNjcuNDY1MSwzMC4xMzU3NyA2Ny40NjUxLDMwLjIzMjY3IEM2Ny41NjM0LDM0Ljk4MTQ3IDY2Ljc3NzMsMzkuODI3MTcgNjUuMTA3MSw0NC4zODIxNyBaIiBpZD0iU2hhcGUiPjwvcGF0aD4KICAgICAgICA8L2c+CiAgICA8L2c+Cjwvc3ZnPg==",
							format: "embeddedSvg",
							weight: "regular",
						},
					},
					target: {
						id: "tvs.sbd.7000",
						type: "Brand",
						url: "https://tv.apple.com/us/channel/mls/tvs.sbd.7000",
					},
					title: "MLS",
					type: "MLS",
					universalLinks: ["https://tv.apple.com/mls"],
				},
				metadata: {
					isApSubscription: true,
					isFirstParty: true,
					isAppleTvPlus: false,
					isTvAppBrand: false,
					isWatchlistEnabled: true,
					shouldTrackPlayActivity: true,
				},
				images: {
					appIcon: {
						height: 1024,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/74/61/a274610a-1537-0429-df1b-afacfad5a478/tvCalistoga-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/{w}x{h}.{f}",
						width: 1024,
					},
					blackLogo: {
						height: 2988,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/ZEvYpFE1EoNYhZmh6GTUhQ/{w}x{h}.{f}",
						width: 2802,
					},
					colorLogo: {
						height: 3000,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/OMtZIPVxM030bG18Buj5gw/{w}x{h}.{f}",
						width: 3000,
					},
					coverArt: {
						height: 2160,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/isvIdExhLoORqDfxoTEhHQ/{w}x{h}.{f}",
						width: 3840,
					},
					logoGlyph: {
						height: 540,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/_n3Zeia0obt4SDPsRCY3cA/{w}x{h}.{f}",
						width: 960,
					},
					squareColorLogo: {
						height: 2802,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/1DxKCeYYsjBZyxFm5SYgUg/{w}x{h}SWL.TVARHBL1.{f}?bColor=000000",
						width: 2802,
					},
					whiteLogo: {
						height: 2988,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Kc1Xx3Z1QBOuXe1EHDu4TA/{w}x{h}.{f}",
						width: 2802,
					},
				},
				cards: {
					tahoma_watchnow: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(20,39,88) p:rgb(232,165,131) s:rgb(246,158,84) t:rgb(190,140,122) q:rgb(201,134,85)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/f2/3e/92/f23e9206-8327-dea8-35e5-24aea4932257/4360e847-6a61-4215-8731-a16040db97e4.png/{w}x{h}sr.{f}",
						width: 2000,
					},
					tahoma_searchlanding: {
						height: 3000,
						isP3: true,
						joeColor: "b:rgb(233,130,33) p:rgb(12,6,1) s:rgb(9,17,39) t:rgb(56,31,8) q:rgb(54,40,38)",
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Features211/v4/79/29/21/79292130-a276-2bcc-06ff-282811d16e37/b08c19c1-5c55-43fd-add4-bc8af491d4a5.png/{w}x{h}sr.{f}",
						width: 2000,
					},
				},
			},
			{
				brandType: "Channel",

				id: "tvs.sbd.lumen",
				name: "Lumen",
				url: "https://tv.apple.com/us/channel/lumen/{id}",
				searchURL: "https://www.lumen.ax/api/appletv/v1/search",
				website: "https://www.lumen.ax/",
				hexColor: "#080809",
				images: {
					appIcon: {
						width: 1024,
						height: 1024,
						// square 图源在非正方形缩略图请求下仍返回方形 App 图标。
						// The square source preserves the square App icon for non-square thumbnail requests.
						url: "https://www.lumen.ax/api/appletv/pub/brand/v1/square/{w}x{h}.{f}",
						supportsLayeredImage: false,
					},
					tvOSAppIcon: {
						width: 1280,
						height: 768,
						url: "https://www.lumen.ax/api/appletv/pub/brand/v1/icon/{w}x{h}.{f}",
						supportsLayeredImage: false,
					},
					shelfImage: {
						width: 1280,
						height: 768,
						url: "https://www.lumen.ax/api/appletv/pub/brand/v1/icon/{w}x{h}.{f}",
						supportsLayeredImage: false,
					},
					shelfItemImage: {
						width: 1000,
						height: 1500,
						joeColor: "b:rgb(8,8,9) p:rgb(255,255,255) s:rgb(220,220,220) t:rgb(210,210,210) q:rgb(190,190,190)",
						url: "https://www.lumen.ax/api/appletv/pub/tile/v1/{w}x{h}sr.{f}",
						isP3: false,
						supportsLayeredImage: false,
					},
					logoGlyph: {
						width: 1764,
						height: 335,
						url: "https://www.lumen.ax/api/appletv/pub/brand/v1/logo/{w}x{h}.{f}",
						supportsLayeredImage: false,
					},
					whiteLogo: {
						width: 1764,
						height: 335,
						url: "https://www.lumen.ax/api/appletv/pub/brand/v1/logo/{w}x{h}.{f}",
						supportsLayeredImage: false,
					},
				},
				tab: {
					// 官方子导航以 Brand 标识品牌入口；Channel 是页面分类，不属于导航 type 枚举。
					type: "Brand",
					destinationType: "Target",
					canBeHiddenFromNavigation: true,
					hexColor: "#080809",
					images: {
						defaultImage: {
							embeddedData:
								"PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSItNjkuMTg2NTYxIC0zNTcuMjIyNjQ2IDEzODMuNzMxNDYzIDEzODMuNzMxNDYzIiBmaWxsPSIjRkZGRkZGIj48ZyB0cmFuc2Zvcm09Im1hdHJpeCgxLDAsMCwxLC0yMjUuNzU2NTkxLDE3MDMuMjIwNzU0KSI+PHBhdGggdHJhbnNmb3JtPSJtYXRyaXgoMTEuNDIwNDg2LDAsMCwxMS40MjA0ODYsMTAyNC41MDUzOTMsLTEzOTkuNTg0Mjg5KSIgZD0iTTAsNS40M0MzLjA4NCw1Ljg0MiA2LjEyOCw2LjM3NyA5LjEzLDcuMDI5QzEwLjU2Myw3LjM0MSAxMS45ODksNy42OCAxMy40MDQsOC4wNDRDMjIuNDUxLDEwLjM3NiAzMS4wNjUsMTMuNzgxIDM5LjEwNiwxOC4xMTRDMzEuNjIyLDEyLjA0NCAyMy4xMDcsNy4yIDEzLjg2NCwzLjg4M0MxMy44NzksMy40OTUgMTMuODg3LDMuMTA2IDEzLjg4NywyLjcxNEMxMy44ODcsLTQuMjg4IDExLjQzMSwtMTAuNzE3IDcuMzMyLC0xNS43NTdDMS45NjEsLTIyLjM2NSAtNi4yMzUsLTI2LjU4NyAtMTUuNDE0LC0yNi41ODdDLTI3LjEyMiwtMjYuNTg3IC0zNy4yMjYsLTE5LjcyIC00MS45MTksLTkuNzk0Qy00My4zMzMsLTYuODAzIC00NC4yNTYsLTMuNTM1IC00NC41ODEsLTAuMDkyQy00My45NjQsLTAuNTI3IC00My4zNDEsLTAuOTUzIC00Mi43MTMsLTEuMzY3Qy00Mi4xNDEsLTQuMzAzIC00MS4wOCwtNy4wNjUgLTM5LjYxNywtOS41NjJDLTM1LjA1OSwtMTcuMzUgLTI2LjYwNSwtMjIuNTgxIC0xNi45MjksLTIyLjU4MUMtMTAuMDg3LC0yMi41ODEgLTMuODU0LC0xOS45NjQgMC44MjEsLTE1LjY3N0M1Ljc2MSwtMTEuMTQ4IDguOTYyLC00Ljc1NSA5LjMwOSwyLjM4OUMyLjg0LDAuNDY4IC0zLjk0NiwtMC43MjEgLTEwLjk1MSwtMS4wNzZDLTEyLjQyOSwtMS4xNTIgLTEzLjkxNywtMS4xODkgLTE1LjQxNCwtMS4xODlDLTI1LjEzMiwtMS4xODkgLTM0LjQ3NywwLjQxMSAtNDMuMTk4LDMuMzYxQy00My42OTcsMy41MzEgLTQ0LjE5NywzLjcwNCAtNDQuNjkzLDMuODgzQy00OC4xMjksNS4xMTYgLTUxLjQ2NCw2LjU2IC01NC42ODIsOC4yMDFMLTU0LjY4NCw4LjIwMkMtNjAuMTI3LDEwLjk3MyAtNjUuMjM4LDE0LjMwMyAtNjkuOTQsMTguMTE2Qy02Ni41NDQsMTYuMjg2IC02My4wNDQsMTQuNjIxIC01OS40NTMsMTMuMTMyQy01NC41NDIsMTEuMDk2IC00OS40NTgsOS4zOSAtNDQuMjMyLDguMDQ0Qy00MS43MjcsMjEuNjgzIC0yOS43NzYsMzIuMDE3IC0xNS40MTQsMzIuMDE3Qy0zLjU0OCwzMi4wMTcgNi42NzEsMjQuOTYzIDExLjI4LDE0LjgxN0MxMC4yMzQsMTMuNzg0IDkuMTYyLDEyLjc3OCA4LjA2NCwxMS44MDJDNC42NDYsMjIuMzQxIC01LjI1MiwyOS45NTkgLTE2LjkyOSwyOS45NTlDLTMwLjA3MiwyOS45NTkgLTQwLjk1OSwyMC4zMDkgLTQyLjg5NCw3LjcwOEMtMzQuMDg3LDUuNTUgLTI0Ljg4NSw0LjQwNyAtMTUuNDE0LDQuNDA3Qy0xMC4xODcsNC40MDcgLTUuMDQyLDQuNzU2IDAsNS40MyIvPjwvZz48L3N2Zz4=",
							format: "embeddedSvg",
							weight: "regular",
						},
					},
				},
			},
			{
				isApSubscription: false,
				isFirstParty: false,
				brandType: "App",
				id: "tvs.sbd.9000",
				name: "Netflix",
				url: "https://tv.apple.com/us/channel/netflix/tvs.sbd.9000",
				appAdamIds: ["363590051"],
				appBundleIds: ["com.netflix.Netflix"],
				appName: "Netflix",
				appStoreUrl: "https://itunes.apple.com/app/id363590051?mt=8",
				isTvAppBrand: false,
				isAppleTvPlus: false,
				isItunes: false,
				isWatchlistEnabled: false,
				shouldTrackPlayActivity: false,
				images: {
					shelfItemImage: {
						width: 1000,
						height: 1500,
						url: "https://images.ctfassets.net/4cd45et68cgf/7LrExJ6PAj6MSIPkDyCO86/542b1dfabbf3959908f69be546879952/Netflix-Brand-Logo.png?w={w}&h={h}&fit=pad&bg=rgb:000000&fm={f}",
						supportsLayeredImage: false,
						joeColor: "b:rgb(0,0,0) p:rgb(255,255,255) s:rgb(220,220,220) t:rgb(210,210,210) q:rgb(190,190,190)",
					},
					appIcon: {
						height: 1024,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/49/40/c4/4940c495-d5d5-00ac-0d3b-65945eb7e4a2/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-0-85-220.png/{w}x{h}.{f}",
						width: 1024,
					},
					tvOSAppIcon: {
						height: 768,
						supportsLayeredImage: true,
						url: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/00/13/44/00134444-de00-232a-57e5-baa75ce19cbf/App_Icon-marketing.lsr/{w}x{h}.{f}",
						width: 1280,
					},
					logoGlyph: {
						height: 58,
						supportsLayeredImage: false,
						url: "https://is1-ssl.mzstatic.com/image/thumb/zkkWXoJCcF9mZkak44N6-A/{w}x{h}.{f}",
						width: 110,
					},
				},
				tab: {
					type: "Brand",
					destinationType: "Target",
					canBeHiddenFromNavigation: true,
				},
			},
		],
		epicShowcase: {
			cachingPolicy: {
				cache: true,
				maxAge: 0,
				type: "RefreshWithCanvas",
			},
			displayType: "epicShowcase",
			header: {
				supportsSeeAllView: false,
				title: "Explore F1 and MLS on Apple TV",
			},
			id: "uts.col.tv-plus-sports-nav",
			items: [
				{
					flavorType: "Flavor_D",
					id: "tvs.sbd.241000",
					images: {
						shelfItemImage: {
							height: 3636,
							isP3: true,
							joeColor: "b:rgb(165,12,0) p:rgb(224,239,248) s:rgb(214,228,238) t:rgb(213,194,198) q:rgb(204,185,191)",
							supportsLayeredImage: false,
							url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/d1/46/52/d146522d-a22b-3e32-a492-ae5f6a44a97b/8a945c7b-f7bf-449f-b765-4de214a35e70.png/{w}x{h}EST.TVAESD01.{f}",
							width: 1680,
						},
					},
					intents: ["NAVIGATE"],
					tagLine: "F1 on Apple TV",
					title: "Formula 1",
					type: "Brand",
					url: "https://tv.apple.com/us/channel/formula-1/tvs.sbd.241000?ctx_proot=tahoma_watchnow",
				},
				{
					flavorType: "Flavor_D",
					id: "tvs.sbd.7000",
					images: {
						shelfItemImage: {
							height: 3636,
							isP3: true,
							joeColor: "b:rgb(27,20,78) p:rgb(213,220,233) s:rgb(97,149,243) t:rgb(176,180,202) q:rgb(83,123,210)",
							supportsLayeredImage: false,
							url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/11/fa/b4/11fab414-711c-4384-3e54-1a8f18177c06/7cb8aeb7-0f9a-4181-9d46-0a340b564283.png/{w}x{h}EST.TVAESD01.{f}",
							width: 1680,
						},
					},
					intents: ["NAVIGATE"],
					tagLine: "MLS on Apple TV",
					title: "MLS",
					type: "Brand",
					url: "https://tv.apple.com/us/channel/mls/tvs.sbd.7000?ctx_proot=tahoma_watchnow",
				},
			],
			url: "https://tv.apple.com/us/collection/explore-f1-and-mls-on-apple-tv/uts.col.tv-plus-sports-nav?ctx_root=tahoma_watchnow&ctx_cvs=uts.tcvs.home-canvas&ctx_proot=tahoma_watchnow&ctx_shelf=uts.shlf.gen.tv-plus-sports-nav",
		},
		profiles: {
			Sports: {
				cachingPolicy: {
					cache: true,
					maxAge: 300,
					type: "RefreshWithInterval",
				},
				displayType: "epicShowcase",
				header: {
					entity: {
						id: "edt.root.tahoma_sports",
						image: {
							height: 1080,
							isP3: false,
							joeColor: "b:rgb(0,68,3) p:rgb(192,225,192) s:rgb(168,219,170) t:rgb(153,194,154) q:rgb(135,189,136)",
							supportsLayeredImage: false,
							url: "https://is1-ssl.mzstatic.com/image/thumb/Features211/v4/28/74/6c/28746c1c-7cc5-578d-660c-afafd8fd4c1d/0a580938-33a7-46f0-a5a4-b9934ad8486f.png/{w}x{h}.{f}",
							width: 1080,
						},
						title: "Explore All Sports",
						url: "https://tv.apple.com/sports",
					},
					entityType: "Root",
					images: {
						headerImage: {
							height: 1080,
							isP3: false,
							joeColor: "b:rgb(0,68,3) p:rgb(192,225,192) s:rgb(168,219,170) t:rgb(153,194,154) q:rgb(135,189,136)",
							supportsLayeredImage: false,
							url: "https://is1-ssl.mzstatic.com/image/thumb/Features211/v4/28/74/6c/28746c1c-7cc5-578d-660c-afafd8fd4c1d/0a580938-33a7-46f0-a5a4-b9934ad8486f.png/{w}x{h}.{f}",
							width: 1080,
						},
					},
					supportsSeeAllView: false,
					title: "Sports",
					url: "https://tv.apple.com/sports",
				},
				id: "uts.col.tv-plus-sports-nav",
				items: [],
				url: "https://tv.apple.com/us/collection/sports/uts.col.PersonalizedLiveSports?ctx_root=tahoma_watchnow&ctx_cvs=uts.tcvs.home-canvas&ctx_proot=tahoma_watchnow&ctx_shelf=uts.shlf.gen.LiveSports",
			},
		},
		bricks: [
			{
				id: "uts.col.tv-plus-sports-nav-brick",
				displayType: "brick",
				header: {
					supportsSeeAllView: false,
					title: "Explore F1, MLS, and MLB",
				},
				url: "https://tv.apple.com/us/collection/explore-f1-mls-and-mlb/uts.col.tv-plus-sports-nav-brick?ctx_root=tahoma_watchnow&ctx_cvs=uts.tcvs.home-canvas&ctx_proot=tahoma_watchnow&ctx_shelf=uts.shlf.gen.tv-plus-sports-nav-brick",
				cachingPolicy: {
					cache: true,
					maxAge: 0,
					type: "RefreshWithCanvas",
				},
				items: [
					{
						flavor: "FullBleed",
						id: "tvs.sbd.241000",
						images: {
							shelfItemImage: {
								height: 3000,
								isP3: true,
								joeColor: "b:rgb(210,220,227) p:rgb(12,9,9) s:rgb(89,8,2) t:rgb(52,51,53) q:rgb(113,51,47)",
								supportsLayeredImage: false,
								url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/83/cb/da/83cbda10-5c59-c960-2a0a-1b80fd309987/a7de939d-fa92-446d-b14c-59f0c4178d81.png/{w}x{h}sr.{f}",
								width: 2000,
							},
						},
						intents: ["NAVIGATE"],
						title: "Formula 1",
						type: "Brand",
						url: "https://tv.apple.com/us/channel/formula-1/tvs.sbd.241000?ctx_proot=tahoma_watchnow",
					},
					{
						flavor: "FullBleed",
						id: "tvs.sbd.7000",
						images: {
							shelfItemImage: {
								height: 3000,
								isP3: true,
								joeColor: "b:rgb(20,39,88) p:rgb(232,165,131) s:rgb(246,158,84) t:rgb(190,140,122) q:rgb(201,134,85)",
								supportsLayeredImage: false,
								url: "https://is1-ssl.mzstatic.com/image/thumb/Features/v4/f2/3e/92/f23e9206-8327-dea8-35e5-24aea4932257/4360e847-6a61-4215-8731-a16040db97e4.png/{w}x{h}sr.{f}",
								width: 2000,
							},
						},
						intents: ["NAVIGATE"],
						title: "MLS",
						type: "Brand",
						url: "https://tv.apple.com/us/channel/mls/tvs.sbd.7000?ctx_proot=tahoma_watchnow",
					},
					{
						eyebrow: "Stream Friday Night Baseball games included with your Apple TV subscription. View the Friday Night Baseball schedule, game highlights, and scores here.",
						flavor: "FullBleed",
						id: "edt.item.62327df1-6874-470e-98b2-a5bbeac509a2",
						images: {
							shelfItemImage: {
								height: 3000,
								isP3: true,
								joeColor: "b:rgb(6,20,57) p:rgb(209,216,226) s:rgb(177,199,238) t:rgb(168,177,192) q:rgb(143,163,202)",
								supportsLayeredImage: false,
								url: "https://is1-ssl.mzstatic.com/image/thumb/Features211/v4/07/96/8d/07968dd9-bc80-24e2-872e-db7d85ba2e09/b610e7cf-e9d0-4374-9f4c-92c33d0f294a.png/{w}x{h}sr.{f}",
								width: 2000,
							},
						},
						title: "Friday Night Baseball",
						type: "Room",
						url: "https://tv.apple.com/us/room/friday-night-baseball/edt.item.62327df1-6874-470e-98b2-a5bbeac509a2?ctx_proot=tahoma_watchnow",
					},
				],
			},
		],
	};

	/**
	 * 将配置派生的完整 Brand 原地写入品牌接口或资源响应共用的 data.channels 字典。
	 * @param {Record<string, Object>} channels - 原响应的 `body.data.channels` 字典，由调用方确认存在或初始化。
	 * @param {BrandContext} options - 本次请求上下文；settings.Brands 为已转换的 ID 数组 / Request context with resolved brand IDs.
	 * @returns {Record<string, Object>} 原 `body.data.channels` 字典引用；已有品牌的订阅、安装、同意和固定状态保留。
	 */
	InjectChannels(channels, options) {
		for (const config of this.#Config.brands) {
			channels[config.id] = this.#BuildBrand(config, options, channels[config.id]);
		}
		return channels;
	}

	/**
	 * 原地补充配置频道的缺省侧栏偏好；不生成外部 App 的同意记录。
	 * @param {Record<string, Object>} brandSidebarSetting - 原响应的 `body.data.brandSidebarSetting` 字典，由调用方确认存在或初始化。
	 * @returns {Record<string, Object>} 原 `body.data.brandSidebarSetting` 字典引用；已有侧栏条目整体保留，不向服务端写回设置。
	 * @see https://github.com/NSRingo/apple.TVKit/blob/main/docs/lumen-user-settings-channel-model.md
	 */
	InjectUTSUserSettings(brandSidebarSetting) {
		for (const { id } of this.#Config.brands.filter(({ tab }) => !tab.target)) {
			brandSidebarSetting[id] ??= { isHidden: false, isPinned: false };
		}
		return brandSidebarSetting;
	}

	/**
	 * 在频道或 Room 末尾追加独立官网外链；不改变 Brand 导航或客户端自动生成的 App 页脚。
	 * @param {Object[]} shelves - 原响应的 `body.data.canvas.shelves` 数组，由调用方确认存在或初始化。
	 * @returns {Object[]} 原 `body.data.canvas.shelves` 数组引用；保留其他行，重复调用替换同 ID 外链行。
	 * @see https://github.com/NSRingo/apple.TVKit/blob/main/docs/lumen-open-app-and-website.md
	 */
	InjectWebsiteLink(shelves) {
		for (const config of this.#Config.brands.filter(({ website }) => website)) {
			const shelf = this.#BuildWebsiteShelf(config);
			const index = shelves.findIndex(({ id }) => id === shelf.id);
			switch (index) {
				case -1:
					shelves.push(shelf);
					break;
				default:
					shelves.splice(index, 1, shelf);
					break;
			}
		}
		return shelves;
	}

	/**
	 * 先查找 ChannelsAndApps 分组，缺少时补齐外层结构并插在 Library 前，没有 Library 时放末尾。
	 * 导航 target 与 data.channels[id] 共用同一完整 Brand。
	 * @param {Object} body - 原响应正文，同时读写 `body.data.applicationProps.tabs` 和 `body.data.channels`。
	 * @param {BrandContext} options - 本次请求上下文；所选 ID 对应的频道生成子导航。
	 * @returns {Object} 原 body 引用。
	 */
	InjectUTSConfigurationChannelsAndApps(body, options) {
		let tab = body.data?.applicationProps?.tabs?.find(({ type }) => type === "ChannelsAndApps");
		for (const config of this.#Config.brands.filter(({ tab }) => !tab.target).reverse()) {
			if (!tab) {
				_.set(body, "data.applicationProps.tabs", body.data?.applicationProps?.tabs ?? []);
				const index = body.data.applicationProps.tabs.findIndex(({ type }) => type === "Library");
				body.data.applicationProps.tabs.splice(index === -1 ? body.data.applicationProps.tabs.length : index, 0, (tab = this.#BuildTab(this.#Config.ChannelsAndApps, options)));
			}
			body.data.channels ??= {};
			const channel = (body.data.channels[config.id] = this.#BuildBrand(config, options, body.data.channels[config.id]));
			const index = tab.subTabs.findIndex(({ target }) => target.id === config.id);
			tab.subTabs.unshift(this.#BuildBrandSubTab(config, channel, index === -1 ? undefined : tab.subTabs.splice(index, 1)[0]));
		}
		return body;
	}

	/**
	 * 按 URL 自带的 pfm 补齐品牌根导航；iPhone 仅补 Apple TV，以已有品牌和主页、资料库定位。
	 * Supplement root brand navigation using the URL-provided pfm, with Apple TV alone on iPhone, using existing brands, Home and Library as anchors.
	 * @param {Object[]} tabs - 原响应的导航数组，由调用方确认存在 / Existing body.data.applicationProps.tabs array.
	 * @param {BrandContext} options - 本次请求的平台与品牌上下文 / Platform and brand context for this request.
	 * @returns {Object[]} 原导航数组引用，已有 tab 保留 / The same navigation array, preserving existing tabs.
	 */
	InjectUTSConfigurationTabs(tabs, options) {
		for (const config of this.#SelectConfigs("RootTabs", options.pfm)) {
			if (!config.tab.target || tabs.some(({ target }) => target?.id === config.id)) continue;
			const position = this.#Config.appleOrder.indexOf(config.id);
			let index =
				this.#Config.appleOrder
					.slice(position + 1)
					.map(id => tabs.findIndex(({ target }) => target?.id === id))
					.find(index => index >= 0) ?? -1;
			if (index === -1) {
				const previous =
					this.#Config.appleOrder
						.slice(0, position)
						.reverse()
						.map(id => tabs.findIndex(({ target }) => target?.id === id))
						.find(index => index >= 0) ?? -1;
				if (previous !== -1) index = previous + 1;
				else {
					const home = tabs.findIndex(({ type }) => type === "WatchNow");
					index = home === -1 ? tabs.findIndex(({ type }) => type === "Library") : home + 1;
					if (index === -1) index = tabs.length;
				}
			}
			tabs.splice(index, 0, this.#BuildTab(config.tab, options));
		}
		return tabs;
	}

	/**
	 * 按配置补入频道卡片；iPhone 不向首页补 Apple TV，缺少频道和 App section 时仅在 Watchlist 锚点确定后创建。
	 * Supplement selected channel cards without adding Apple TV to iPhone Home, creating Channels and Apps only at a confirmed Watchlist anchor.
	 * @param {Object} body - 原响应正文，同时读写 `body.data.canvas.shelves` 和 `body.data.channels`。
	 * @param {BrandContext} options - 本次请求上下文；使用已启用的品牌配置补入卡片 / Request context; supplement cards from the enabled brand configurations.
	 * @returns {Object} 原 body 引用。
	 */
	InjectWatchNowLockup(body, options) {
		const configs = this.#SelectConfigs("Home", options.pfm);
		const shelves = body.data?.canvas?.shelves ?? [];
		const { matches: lockups } = this.#FindShelves(shelves, ({ displayType }) => displayType === "channelLockup" || displayType === "brandLockup");
		for (const shelf of lockups) {
			if (configs.length) {
				body.data.channels ??= {};
				this.#InjectCards(body.data.channels, shelf, configs, options, "tahoma_watchnow");
			}
		}
		const existing = this.#FindSection(shelves, ({ id }) => id === "uts.shlfsect.moretv");
		const { index: watchlistIndex } = this.#FindShelves(
			shelves,
			shelf => shelf === existing?.shelf,
			({ id }) => id === "uts.col.Watchlist",
		);
		let channelsAndApps = existing?.section;
		const channels = configs.filter(({ brandType }) => brandType);
		if (channels.length) {
			switch (channelsAndApps) {
				case undefined:
					switch (watchlistIndex) {
						case -1:
							break;
						default: {
							_.set(body, "data.canvas.shelves", shelves);
							channelsAndApps = this.#BuildShelf({ id: "uts.shlfsect.moretv", title: this.#Config.ChannelsAndApps.title, items: [] }, options, undefined, ["title"]);
							const door = shelves[watchlistIndex - 1];
							switch (door?.displayType) {
								case "doorLockupWithSections":
									door.sections ??= [];
									door.sections.push(channelsAndApps);
									break;
								default:
									shelves.splice(watchlistIndex, 0, { id: "uts.col.MyTv", displayType: "doorLockupWithSections", header: { supportsSeeAllView: false }, sections: [channelsAndApps] });
									break;
							}
							break;
						}
					}
					break;
			}
			switch (channelsAndApps) {
				case undefined:
					break;
				default:
					body.data.channels ??= {};
					this.#InjectCards(body.data.channels, channelsAndApps, channels, options, "tahoma_watchnow");
					break;
			}
		}
		return body;
	}

	/**
	 * F1/MLS 任一启用时使用官方 Sports 空壳承载当前品牌卡片；仅启用 MLB 时使用旧 brick。
	 * Use the native Sports shell for the current brand cards when F1 or MLS is enabled, falling back to the legacy brick for MLB alone.
	 * 原位更新已有体育行或在热门电影前插入。
	 * Update an existing sports shelf in place or insert it before popular movies.
	 * @param {Object[]} shelves - 原响应的 `body.data.canvas.shelves` 数组，由调用方确认存在。
	 * @param {Record<string, Object>} channels - 原响应的 `body.data.channels` 字典，由调用方确认存在或初始化。
	 * @param {BrandContext} options - 本次请求上下文；settings.Brands 仅控制补入，已有卡片保留 / Request context; brand selection only supplements missing cards.
	 * @returns {Object[]} 原 shelves 引用；Brand 元数据同时补入 channels，Room 不创建品牌记录。
	 */
	InjectSports(shelves, channels, options) {
		let config;
		let profile;
		switch (true) {
			case options.settings.Brands.includes("tvs.sbd.241000") || options.settings.Brands.includes("tvs.sbd.7000"):
				profile = this.#Config.profiles.Sports;
				config = { ...this.#Config.epicShowcase, ...profile, items: this.#Config.epicShowcase.items };
				break;
			case options.settings.Brands.includes("edt.item.62327df1-6874-470e-98b2-a5bbeac509a2"):
				config = this.#Config.bricks[0];
				break;
		}
		switch (config) {
			case undefined:
				break;
			default: {
				const { index, state } = this.#FindShelves(
					shelves,
					({ id }) => id === config.id || id === this.#Config.epicShowcase.id || this.#Config.bricks.some(config => config.id === id),
					({ id }) => id === "uts.col.home-popular-movies",
				);
				switch (index) {
					case -1:
						break;
					default: {
						const shelf = this.#BuildShelf(config, options, state, ["header.title"], Boolean(profile));
						switch (shelf.items.length) {
							case 0:
								break;
							default:
								switch (shelf === state) {
									case false:
										shelves.splice(index, state ? 1 : 0, shelf);
										break;
								}
								for (const brand of this.#Config.brands.filter(({ id }) => config.items.some(item => item.id === id))) channels[brand.id] = this.#BuildBrand(brand, options, channels[brand.id]);
								break;
						}
						break;
					}
				}
				break;
			}
		}
		return shelves;
	}

	/**
	 * 在原站 Browse 网格补齐苹果频道并首插第三方；缺少网格时仅为第三方创建。
	 * 两条 landing 路径共用此结构，不生成 Room 或搜索结果 BR 行。
	 * @param {Object} body - 原响应正文，同时读写 `body.data.canvas.shelves` 和 `body.data.channels`。
	 * @param {BrandContext} options - 本次请求上下文；使用 settings.Brands 选择苹果频道 / Request context with selected brand IDs.
	 * @returns {Object} 原 body 引用。
	 */
	InjectSearchLanding(body, options) {
		let { state: shelf } = this.#FindShelves(body.data?.canvas?.shelves ?? [], ({ displayType, isGrid }) => displayType === "brick" && isGrid);
		const configs = [];
		for (const config of this.#Config.brands) {
			switch (config.brandType) {
				case "Channel":
				case "App":
					if (!shelf) {
						shelf = this.#BuildSearchLandingShelf(config);
						_.set(body, "data.canvas.shelves", body.data?.canvas?.shelves ?? []);
						body.data.canvas.shelves.unshift(shelf);
					}
					break;
				default:
					if (!shelf || shelf.id?.endsWith("-browse")) continue;
					break;
			}
			configs.push(config);
		}
		if (configs.length) {
			body.data.channels ??= {};
			this.#InjectCards(body.data.channels, shelf, configs, options, "tahoma_searchlanding");
		}
		return body;
	}

	/**
	 * 在主搜索响应中注入前缀匹配的频道导航，并按 key 合并 Lumen 影视结果。
	 * Inject prefix-matched navigation and authenticated Lumen media results into the main search response.
	 * @param {Object} body - 原响应正文，读写 `data.canvas.shelves` 和 `data.channels` / Original response using canvas shelves and the channels dictionary.
	 * @param {BrandContext & BrandSearchOptions} options - 本次请求上下文与搜索参数 / Request context and search options.
	 * @returns {Promise<Object>} 解析为原 body 引用 / The original body reference.
	 */
	async InjectSearch(body, options) {
		const { topResultsOnly } = options;
		const { term, keyword, config, matches } = this.#ResolveSearch(options);
		const items = keyword && config ? await this.#SearchLumen(config, term, options.lumenKey) : [];
		if (matches || items.length) {
			const channel = body.data?.channels?.[config.id] ?? this.#BuildBrand(config, options, undefined);
			const brands = matches ? [channel] : [];
			const categories = this.#BuildSearchCategoryShelves(options, term);
			_.set(body, "data.canvas.shelves", body.data?.canvas?.shelves ?? []);
			let navigation = brands;
			let selectedCategories = categories;
			switch (Boolean(topResultsOnly)) {
				case true:
					navigation = [...brands, ...items];
					selectedCategories = categories.filter(({ id }) => id === "uts.col.search.TR");
					break;
				default:
					switch (brands.length) {
						case 0:
							selectedCategories = [];
							break;
					}
					break;
			}
			for (const category of selectedCategories) {
				const { state: existing } = this.#FindShelves(body.data.canvas.shelves, ({ id }) => id === category.id);
				const shelf = existing ?? { ...category };
				switch (body.data.canvas.shelves.indexOf(shelf)) {
					case -1: {
						let index = 0;
						switch (category.id) {
							case "uts.col.search.TR":
								break;
							default:
								index = body.data.canvas.shelves.findIndex(({ id }) => id === "uts.col.search.PN");
								switch (index) {
									case -1:
										index = body.data.canvas.shelves.length;
										break;
								}
								break;
						}
						body.data.canvas.shelves.splice(index, 0, shelf);
						break;
					}
				}
				_.set(shelf, "items", this.#PrependMissing(shelf.items ?? [], navigation));
			}
			switch (topResultsOnly) {
				case false: {
					const injected = items.length ? [this.#BuildSearchResultShelf(channel, items)] : [];
					_.set(body, "data.canvas.shelves", this.#PrependMissing(body.data.canvas.shelves, injected));
					break;
				}
			}
			_.set(body, ["data", "channels", channel.id], channel);
		}
		return body;
	}

	/**
	 * 将前缀匹配频道及鉴权影视结果合并到 Top Results shelf。
	 * Merge a prefix-matched channel and authenticated media results into the Top Results shelf.
	 * @param {Object} body - 原响应正文，读写 `data.shelf` 和 `data.channels` / Original response using a shelf and channels dictionary.
	 * @param {BrandContext & BrandSearchOptions} options - 本次请求上下文与搜索参数 / Request context and search options.
	 * @returns {Promise<Object>} 解析为原 body 引用 / The original body reference.
	 */
	async InjectTopResults(body, options) {
		const { term, keyword, config, matches } = this.#ResolveSearch(options);
		const items = keyword && config ? await this.#SearchLumen(config, term, options.lumenKey) : [];
		if (matches || items.length) {
			const channel = body.data?.channels?.[config.id] ?? this.#BuildBrand(config, options, undefined);
			const brands = matches ? [channel] : [];
			const category = this.#BuildSearchCategoryShelves(options, term).find(({ id }) => id === "uts.col.search.TR");
			_.set(body, "data.shelf", body.data?.shelf ?? { ...category });
			const navigation = [...brands, ...items];
			_.set(body, "data.shelf.items", this.#PrependMissing(body.data.shelf.items ?? [], navigation));
			_.set(body, ["data", "channels", channel.id], channel);
		}
		return body;
	}

	/**
	 * 将前缀匹配的 Lumen Brand 注入 Brand Results shelf，不查询影视后端。
	 * Inject a prefix-matched Lumen Brand into the Brand Results shelf without querying the media backend.
	 * @param {Object} body - 原响应正文，读写 `data.shelf` 和 `data.channels` / Original response using a shelf and channels dictionary.
	 * @param {BrandContext & {searchTerm: string}} options - 本次请求上下文与搜索词 / Request context and search term.
	 * @returns {Object} 原 body 引用 / The original body reference.
	 */
	InjectBrandResults(body, options) {
		const { config, matches } = this.#ResolveSearch(options);
		if (matches) {
			const channel = body.data?.channels?.[config.id] ?? this.#BuildBrand(config, options, undefined);
			const category = this.#BuildSearchCategoryShelves(options, options.searchTerm).find(({ id }) => id === "uts.col.search.BR");
			_.set(body, "data.shelf", body.data?.shelf ?? { ...category });
			_.set(body, "data.shelf.items", this.#PrependMissing(body.data.shelf.items ?? [], [channel]));
			_.set(body, ["data", "channels", channel.id], channel);
		}
		return body;
	}

	/**
	 * 解析三个搜索分支共用的原始搜索词、匹配词、Lumen 配置和名称前缀结果。
	 * Resolve the shared search term, normalized keyword, Lumen configuration and prefix-match result for the three search branches.
	 * @private
	 * @param {BrandSearchOptions} options - 搜索参数；不读取 key 或修改响应 / Search options without reading keys or mutating responses.
	 * @returns {{term: string, keyword: string, config: BrandConfig | undefined, matches: boolean}} 原始搜索词、匹配词、可选 Lumen 配置和命中状态 / Original term, normalized keyword, optional Lumen configuration and match state.
	 */
	#ResolveSearch(options) {
		const term = options.searchTerm;
		const keyword = term.trim().toLowerCase();
		const config = this.#Config.brands.find(({ searchURL }) => searchURL);
		return { term, keyword, config, matches: Boolean(keyword && config?.name.toLowerCase().startsWith(keyword)) };
	}

	/**
	 * 查询 Lumen 影视搜索接口，不构建 Brand 或修改 Apple 搜索响应。
	 * Query the Lumen media search API without building Brands or mutating Apple search responses.
	 * @private
	 * @param {BrandConfig} config - 已选择的 Lumen 频道配置 / Selected Lumen channel configuration.
	 * @param {string} term - 原始搜索词 / Original search term.
	 * @param {string} [key] - 原始 Lumen API 密钥；由本方法 trim 并在为空时跳过请求 / Raw Lumen API key, trimmed internally and skipped when empty.
	 * @returns {Promise<Object[]>} 影视结果数组；无 key、请求或解析失败时返回空数组 / Media results, or an empty array when the key is absent or request processing fails.
	 */
	async #SearchLumen(config, term, key) {
		const apiKey = key?.trim();
		if (!apiKey) return [];
		try {
			const url = new URL(config.searchURL);
			url.searchParams.set("q", term);
			const response = await fetch({ url: url.toString(), headers: { "X-Lumen-Key": apiKey }, timeout: 5 });
			switch (response.ok) {
				case false:
					throw new Error(`Lumen search HTTP ${response.status}`);
			}
			const { items } = JSON.parse(response.body);
			switch (Array.isArray(items)) {
				case false:
					throw new TypeError("Lumen search items must be an array");
			}
			return items;
		} catch (error) {
			Console.error(`${this.Name}.InjectSearch`, error);
			return [];
		}
	}

	/**
	 * 只把缺失 ID 前置到数组，已有对象及其相对顺序保持不变；没有新增时保留原数组引用。
	 * Prepend only missing IDs while preserving existing objects and their relative order, retaining the original array when nothing is added.
	 * @private
	 * @param {Object[]} items - 原数组 / Original array.
	 * @param {Object[]} navigation - 本次候选导航项 / Candidate navigation items.
	 * @returns {Object[]} 缺失项与原数组组成的新数组，或没有缺失项时的原数组引用 / New array with missing items followed by existing items, or the original array when none are missing.
	 */
	#PrependMissing(items, navigation) {
		const additions = navigation.filter(({ id }) => !items.some(item => item.id === id));
		return additions.length ? [...additions, ...items] : items;
	}

	/**
	 * 按注入场景和 URL 自带的 pfm 选择配置，保留构造器已确定的内置品牌顺序。
	 * Select configs by injection scene and the URL-provided pfm while preserving the constructor's built-in brand order.
	 * @private
	 * @param {'Home'|'RootTabs'} scene - 首页卡片或根导航 / Home cards or root navigation.
	 * @param {string|null} [pfm] - 请求 URL 自带的官方平台参数 / Official platform parameter from the request URL.
	 * @returns {BrandConfig[]} 当前场景配置，顺序与 #Config.brands 一致 / Configs for the scene in #Config.brands order.
	 */
	#SelectConfigs(scene, pfm) {
		let configs = this.#Config.brands;
		switch (scene) {
			case "Home":
				switch (pfm) {
					case "iphone":
						configs = configs.filter(({ id }) => id !== "tvs.sbd.4000");
						break;
				}
				break;
			case "RootTabs":
				switch (pfm) {
					case "iphone":
						configs = configs.filter(({ id }) => id === "tvs.sbd.4000");
						break;
				}
				break;
		}
		return configs;
	}

	/**
	 * 查询全部目标 Shelf，并返回首个目标或按优先级回退的锚点位置；锚点只提供位置，不冒充已有目标。
	 * Find all target shelves and return the first target or a prioritized anchor position without treating an anchor as a target.
	 * @private
	 * @param {Object[]} shelves - 需要查找的原数组 / Original array to search.
	 * @param {(shelf: Object) => boolean} match - 目标匹配条件 / Target predicate.
	 * @param {...(shelf: Object) => boolean} anchors - 按优先级排列的锚点条件 / Anchor predicates in priority order.
	 * @returns {{matches: Object[], index: number, state: Object|undefined}} 全部目标、最终索引与首个真实目标；未命中目标时 state 为 undefined / All targets, final index and first actual target; state is undefined when only an anchor is found.
	 */
	#FindShelves(shelves, match, ...anchors) {
		const matches = shelves.filter(match);
		const state = matches[0];
		let index = state === undefined ? -1 : shelves.indexOf(state);
		for (const anchor of anchors) {
			switch (index) {
				case -1:
					index = shelves.findIndex(anchor);
					break;
			}
		}
		return { matches, index, state };
	}

	/**
	 * 查询 doorLockupWithSections 内的目标 Section 及其父 Shelf，复用统一 Shelf 查询并保留两者的所属关系。
	 * Find a target section inside doorLockupWithSections and its parent shelf through the shared shelf query while preserving their relationship.
	 * @private
	 * @param {Object[]} shelves - 需要查找的 Shelf 原数组 / Original shelf array to search.
	 * @param {(section: Object) => boolean} match - Section 匹配条件 / Section predicate.
	 * @returns {{shelf: Object, section: Object}|undefined} 首个匹配 Section 及其父 Shelf；未找到时返回 undefined / First matching section and its parent shelf, or undefined when absent.
	 */
	#FindSection(shelves, match) {
		const { state: shelf } = this.#FindShelves(shelves, shelf => shelf.displayType === "doorLockupWithSections" && shelf.sections?.some(match));
		const section = shelf?.sections.find(match);
		return section === undefined ? undefined : { shelf, section };
	}

	/**
	 * 按原生顺序补入启用的 Brand/Room 卡片；同模板保留原行，切换模板时继承原有卡片。
	 * Supplement enabled Brand/Room cards in native order, preserving the existing shelf for the same template and retaining its cards when switching templates.
	 * @private
	 * @param {Object} config - #Config.epicShowcase 与 profiles.Sports 的合并模板、#Config.bricks 或频道 section / Template merging #Config.epicShowcase with profiles.Sports, or one from #Config.bricks or a channel section.
	 * @param {BrandContext} options - 本次语言与品牌选择 / Locale and brand selection for this response.
	 * @param {Object} [state] - 任一已知模板的已有对象；切换时仅继承其 items / Existing object in any known template; only its items are inherited when switching.
	 * @param {string[]} [localizationPaths=["header.title"]] - 需要本地化的字段路径 / Field paths to localize.
	 * @param {boolean} [replaceHeader=false] - 同 ID 时也用配置替换 header；保留行、卡片及其他状态 / Replace the header from config even for the same ID while retaining the shelf, cards and other state.
	 * @returns {Object} 原位补齐的已有对象或新建对象；全关时不添加卡片 / Existing object supplemented in place or a new object; no cards are added when all brands are disabled.
	 */
	#BuildShelf(config, { locale, settings }, state, localizationPaths = ["header.title"], replaceHeader = false) {
		let shelf;
		switch (state?.id === config.id) {
			case true:
				shelf = state;
				break;
			default:
				shelf = { ...config, items: [...(state?.items ?? [])] };
				switch (config.cachingPolicy) {
					case undefined:
						break;
					default:
						shelf.cachingPolicy = { ...config.cachingPolicy };
						break;
				}
				break;
		}
		switch (config.header) {
			case undefined:
				break;
			default:
				if (shelf !== state || replaceHeader) {
					shelf.header = {
						...config.header,
						...(config.header.entity ? { entity: { ...config.header.entity, ...(config.header.entity.image ? { image: { ...config.header.entity.image } } : {}) } } : {}),
						...(config.header.images ? { images: Object.fromEntries(Object.entries(config.header.images).map(([key, image]) => [key, { ...image }])) } : {}),
					};
				}
				break;
		}
		this.#Localize(shelf, localizationPaths, locale);
		for (const [position, item] of config.items.entries()) {
			if (!settings.Brands.includes(item.id) || shelf.items.some(({ id }) => id === item.id)) continue;
			const card = this.#Localize({ ...item, url: item.url, images: { shelfItemImage: { ...item.images.shelfItemImage } } }, ["title"], locale);
			if (item.intents) card.intents = [...item.intents];
			const later = config.items.slice(position + 1);
			let index = later.map(({ id }) => shelf.items.findIndex(entry => entry.id === id)).find(index => index >= 0) ?? -1;
			switch (index) {
				case -1: {
					const earlier = config.items.slice(0, position).reverse();
					const previous = earlier.map(({ id }) => shelf.items.findIndex(entry => entry.id === id)).find(index => index >= 0) ?? -1;
					index = previous + 1;
					break;
				}
			}
			shelf.items.splice(index, 0, card);
		}
		return shelf;
	}

	/**
	 * 采用美服实际 ExternalLink 的 epicShowcase / Flavor_D 包装，不伪造 Brand 的打开 App 字段。
	 * @private
	 * @param {BrandConfig} config - #Config.brands 中包含 website 的第三方品牌配置。
	 * @returns {Object} 独立官网行；collection URL 保留美服模板，URL 由客户端外链路由转换为 AppPunchout.contextData.openUrl。
	 */
	#BuildWebsiteShelf(config) {
		const id = config.id.split(".").at(-1);
		return {
			id: `edt.col.${id}-website`,
			displayType: "epicShowcase",
			header: { supportsSeeAllView: false },
			url: `https://tv.apple.com/us/collection/edt.col.${id}-website`,
			items: [
				{
					id: `edt.item.${id}-website`,
					type: "ExternalLink",
					flavorType: "Flavor_D",
					isExternalUrl: true,
					tagLine: `打开 ${config.name} 官网`,
					shortNote: config.website,
					url: config.website,
					images: { shelfItemImage: { ...config.images.appIcon } },
				},
			],
		};
	}

	/**
	 * 按本次语言构建原生导航或频道分组，复制目标、通用链接或子项数组。
	 * Build native navigation or a channel group for this locale, copying its target, universal links or subtab array.
	 * @private
	 * @param {Object} template - destinationType 为 Target 或 SubTabs 的导航原文模板 / Unlocalized navigation template with destinationType Target or SubTabs.
	 * @param {BrandContext} context - 使用其中已确定的 locale / Context containing the resolved locale.
	 * @returns {Object} 本次响应的独立导航对象 / Independent navigation object for this response.
	 */
	#BuildTab(template, { locale }) {
		return this.#Localize({ ...template, ...(template.target ? { target: { ...template.target }, universalLinks: [...template.universalLinks] } : { subTabs: [...template.subTabs] }) }, ["title"], locale);
	}

	/**
	 * 组装 ChannelsAndApps 分组的频道子导航，target 复用已构建的完整 Brand。
	 * @private
	 * @param {BrandConfig} config - #Config.brands[] 中的频道配置，tab 为子导航模板。
	 * @param {Object} channel - 原响应的 `body.data.channels[config.id]` 完整 Brand。
	 * @param {Object} [state] - 原响应 `body.data.applicationProps.tabs[]` 中 ChannelsAndApps 分组的已有 `subTabs[]` 子导航。
	 * @returns {Object} 写入该分组 `subTabs[]` 的子导航，保留已有固定状态。
	 */
	#BuildBrandSubTab(config, channel, state) {
		return {
			...state,
			...config.tab,
			// 菜单与完整 Brand 共用配置的接入类型；客户端据此设置 Hide 的 isChannel 参数。
			brandType: config.brandType,
			title: channel.title,
			isPinned: state?.isPinned ?? channel.isPinned,
			images: { ...state?.images, ...config.tab.images, defaultImage: { ...(config.tab.images?.defaultImage ?? channel.images.appIcon) } },
			target: channel,
			universalLinks: [channel.url],
		};
	}

	/**
	 * 组装 data.canvas.shelves[] 的搜索 Browse 网格模板。
	 * @private
	 * @param {Pick<BrandConfig, 'id'>} channel - 用于派生 Browse 集合 ID 的第三方配置。
	 * @returns {Object} items 为空数组的 brick 网格。
	 */
	#BuildSearchLandingShelf(channel) {
		return {
			id: `edt.col.${channel.id.split(".").at(-1)}-browse`,
			displayType: "brick",
			isGrid: true,
			header: { title: "Browse", supportsSeeAllView: false },
			items: [],
		};
	}

	/**
	 * 组装 data.canvas.shelves[] 或 data.shelf 使用的官方 TR、BR 分类，并按本次语言生成标题。
	 * Build official TR/BR categories for data.canvas.shelves[] or data.shelf, generating titles for this locale.
	 * @private
	 * @param {BrandContext} context - 使用其中已确定的语言 / Context containing the resolved locale.
	 * @param {string} term - 需要编码到分类导航 URL 的原始搜索词 / Original search term to encode in category URLs.
	 * @returns {Object[]} TR、BR 顺序的分类对象，保留官方 ID 契约 / Category objects in TR/BR order, preserving official IDs.
	 */
	#BuildSearchCategoryShelves({ locale }, term) {
		return [{ id: "uts.col.search.TR", title: "Top Results", displayType: "cardLockup", slug: "top-results" }, this.#Localize({ id: "uts.col.search.BR", title: "Channels & Apps", displayType: "lockup", slug: "channels--apps" }, ["title"], locale)].map(({ slug, ...category }) => ({
			...category,
			header: { title: category.title, supportsSeeAllView: true, url: `https://tv.apple.com/us/shelf/${slug}/${category.id}?searchTerm=${encodeURIComponent(term)}` },
			url: `https://tv.apple.com/us/collection/${slug}/${category.id}?searchTerm=${encodeURIComponent(term)}`,
			items: [],
		}));
	}

	/**
	 * 组装 data.canvas.shelves[] 的频道影视结果行，集合 ID 从 Brand ID 派生。
	 * @private
	 * @param {Object} channel - 提供 ID 和标题的完整 Brand。
	 * @param {Object[]} items - 后端影视卡片，直接复用此数组。
	 * @returns {Object} cardLockup 内容行。
	 */
	#BuildSearchResultShelf(channel, items) {
		return {
			id: `edt.shelf.${channel.id.split(".").at(-1)}-search`,
			title: channel.title,
			header: { title: channel.title },
			displayType: "cardLockup",
			items,
		};
	}

	/**
	 * 苹果按原生顺序补缺项，第三方沿用首插；卡片与品牌字典分别使用对应协议结构。
	 * @private
	 * @param {Record<string, Object>} channels - 原响应的 `body.data.channels` 字典，由调用方确认存在或初始化。
	 * @param {Object} container - 原响应的 `body.data.canvas.shelves[]` 或 `body.data.canvas.shelves[].sections[]` 对象，原地修改其 `items`。
	 * @param {BrandConfig[]} configs - 按 ID 选择的频道配置，由调用方确认非空。
	 * @param {BrandContext} options - 传给 BuildBrand 的本次请求上下文。
	 * @param {'tahoma_watchnow'|'tahoma_searchlanding'} rootId - 官方页面根 ID，直接选取苹果频道 cards 素材。
	 * @returns {void} 原地补入卡片与品牌，保留已有苹果卡片及其 URL。
	 */
	#InjectCards(channels, container, configs, options, rootId) {
		const items = container.items ?? [];
		const appleOrder = this.#Config.appleOrder;
		const thirdPartyBrands = [];
		for (const config of configs) {
			const channel = this.#BuildBrand(config, options, channels[config.id]);
			channels[channel.id] = channel;
			if (config.brandType) thirdPartyBrands.push(channel);
			else if (!items.some(({ id }) => id === config.id)) {
				const position = appleOrder.indexOf(config.id);
				let index =
					appleOrder
						.slice(position + 1)
						.map(id => items.findIndex(item => item.id === id))
						.find(index => index >= 0) ?? -1;
				if (index === -1)
					index =
						(appleOrder
							.slice(0, position)
							.reverse()
							.map(id => items.findIndex(item => item.id === id))
							.find(index => index >= 0) ?? -1) + 1;
				items.splice(index, 0, {
					id: config.id,
					type: "Brand",
					title: channel.title,
					url: channel.url,
					flavor: "FullBleed",
					intents: ["NAVIGATE"],
					images: { shelfItemImage: { ...config.cards[rootId] } },
				});
			}
		}
		container.items = thirdPartyBrands.length ? [...thirdPartyBrands, ...items.filter(({ id }) => !thirdPartyBrands.some(brand => brand.id === id))] : items;
	}

	/**
	 * 保留原站苹果 Brand；新建品牌时本地化名称，第三方沿用各自接入定义与已有标题优先级。
	 * Preserve upstream Apple brands; localize newly built brand names, retaining third-party integration definitions and title precedence.
	 * @private
	 * @param {BrandConfig} config - #Config.brands 中的服务身份、端点、素材与原文名称 / Service identity, endpoints, images and unlocalized names from #Config.brands.
	 * @param {BrandContext} options - 本次语言与平台；平台决定宿主和 App 图标，链接保留配置模板 / Locale and platform; platform selects the host and App icon, while links preserve configured templates.
	 * @param {Object} [state] - 已有品牌记录；保留其订阅、安装、同意和固定状态 / Existing brand record, preserving subscription, installation, consent and pinning state.
	 * @returns {Object} 导航、卡片和 data.channels[id] 共用的完整 Brand / Complete Brand shared by navigation, cards and data.channels[id].
	 * @see https://github.com/NSRingo/apple.TVKit/blob/main/docs/channels-apps-brand-taxonomy.md
	 */
	#BuildBrand(config, { pfm, locale }, state) {
		// Config 的 App 身份优先，缺少时采用官方平台宿主，tvOS 图标优先取 images.tvOSAppIcon。
		// Configured App identity takes precedence over the platform host, and tvOS icons prefer images.tvOSAppIcon.
		const images = { ...config.images };
		switch (pfm) {
			case "atv":
			case "appletv":
				images.appIcon = images.tvOSAppIcon ?? images.appIcon;
				break;
		}
		let appHost, defaults;
		switch (pfm) {
			case "iphone":
			case "ipad":
				appHost = { appAdamIds: ["1174078549"], appBundleIds: ["com.apple.tv"], appName: "Apple TV" };
				break;
			default:
				appHost = { appAdamIds: ["1171145244"], appBundleIds: ["com.apple.TVWatchList"], appName: "TV" };
				break;
		}
		delete images.tvOSAppIcon;
		switch (config.brandType) {
			case "Channel":
				defaults = { isApSubscription: true, isFirstParty: true, isConsented: true, isInstalled: true, isSubscribed: true };
				break;
			case "App":
				defaults = { isApSubscription: false, isFirstParty: false };
				break;
			default: {
				if (state) return state;
				const brand = {
					id: config.id,
					name: config.name,
					title: config.name,
					type: "Brand",
					url: config.url,
					hexColor: "#000000",
					...config.metadata,
					...appHost,
					images: Object.fromEntries(Object.entries(images).map(([key, image]) => [key, { ...image }])),
				};
				return this.#Localize(brand, ["name", "title"], locale);
			}
		}
		const brand = Object.assign(state ?? {}, {
			...state,
			id: config.id,
			name: config.name,
			title: config.title ?? state?.title ?? config.name,
			type: config.type ?? "Brand",
			flavor: config.flavor ?? "FullBleed",
			url: (config.url ?? `https://tv.apple.com/us/channel/{id}`).replace("{id}", config.id),
			searchURL: config.searchURL ?? state?.searchURL,
			intents: [...(config.intents ?? state?.intents ?? ["NAVIGATE"])],
			isPinned: state?.isPinned ?? config.isPinned ?? false,
			appAdamIds: [...(config.appAdamIds ?? appHost.appAdamIds)],
			appBundleIds: [...(config.appBundleIds ?? appHost.appBundleIds)],
			appName: config.appName ?? appHost.appName,
			appStoreUrl: config.appStoreUrl ?? state?.appStoreUrl,
			hexColor: config.hexColor ?? state?.hexColor,
			// Config 显式 true/false 优先；缺省由 Channel/App 的默认值决定，不代表真实授权。
			// Explicit Config flags take precedence; Channel/App defaults do not establish playback authorization.
			isApSubscription: config.isApSubscription ?? defaults.isApSubscription,
			isAppleMusicImmersiveBrand: config.isAppleMusicImmersiveBrand ?? state?.isAppleMusicImmersiveBrand ?? false,
			isAppleTvPlus: config.isAppleTvPlus ?? state?.isAppleTvPlus ?? false,
			// 已有账户状态优先；Channel 保留原显示默认值，App 不补造缺失的账户状态。
			// Preserve upstream account state; Channels retain their display defaults and Apps leave missing account state unset.
			isConsented: state?.isConsented ?? config.isConsented ?? defaults.isConsented,
			isFirstParty: config.isFirstParty ?? defaults.isFirstParty,
			isInstalled: state?.isInstalled ?? config.isInstalled ?? defaults.isInstalled,
			isItunes: config.isItunes ?? state?.isItunes ?? false,
			isMountainBrand: config.isMountainBrand ?? state?.isMountainBrand ?? false,
			isStaging: config.isStaging ?? state?.isStaging ?? false,
			isSubscribed: state?.isSubscribed ?? config.isSubscribed ?? defaults.isSubscribed,
			// true 对应 tvs.sbd.3000（TV app 聚合品牌），并非“在 TV 内播放”的开关。
			// true identifies the TV app aggregate brand, not an in-app playback switch.
			isTvAppBrand: config.isTvAppBrand ?? state?.isTvAppBrand ?? false,
			// 缺少继续观看/进度上报声明时关闭，不能照搬官方 Channel 的开启值。
			// Missing watchlist/tracking declarations default to false rather than copying official Channel capabilities.
			isWatchlistEnabled: config.isWatchlistEnabled ?? state?.isWatchlistEnabled ?? false,
			shouldTrackPlayActivity: config.shouldTrackPlayActivity ?? state?.shouldTrackPlayActivity ?? false,
			images: { ...state?.images, ...Object.fromEntries(Object.entries(images).map(([key, image]) => [key, { ...image }])) },
		});
		return this.#Localize(brand, ["name", "title"], locale);
	}
}
