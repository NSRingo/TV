import { URL } from "@nsnanocat/url";
import { Console } from "@nsnanocat/util";

/**
 * 在请求阶段按 Brand 改写语言、地区与 storefront。
 * Redirect request locale, region and storefront by Brand.
 */
export default class RedirectBrand {
	static #Config = {
		Locale: {
			"zh-Hans-CN": { locale: "zh-Hans", countryCode: "CN", xAppleILocale: "zh-Hans_CN", label: "简体中文（中国大陆）" },
			"zh-Hans-SG": { locale: "zh-Hans", countryCode: "SG", xAppleILocale: "zh-Hans_SG", label: "简体中文（新加坡）" },
			"zh-Hans-US": { locale: "zh-Hans", countryCode: "US", xAppleILocale: "zh-Hans_US", label: "简体中文（美国）" },
			"zh-Hant-TW": { locale: "zh-Hant", countryCode: "TW", xAppleILocale: "zh-Hant_TW", label: "繁体中文（中国台湾）" },
			"yue-Hant-HK": { locale: "yue-Hant", countryCode: "HK", xAppleILocale: "yue-Hant_HK", label: "粤语繁体（中国香港）" },
			"en-US": { locale: "en-US", countryCode: "US", xAppleILocale: "en_US", label: "英语（美国）" },
			"en-GB": { locale: "en-GB", countryCode: "GB", xAppleILocale: "en_GB", label: "英语（英国）" },
			"en-AU": { locale: "en-AU", countryCode: "AU", xAppleILocale: "en_AU", label: "英语（澳大利亚）" },
			"en-CA": { locale: "en-CA", countryCode: "CA", xAppleILocale: "en_CA", label: "英语（加拿大）" },
			"en-IE": { locale: "en-IE", countryCode: "IE", xAppleILocale: "en_IE", label: "英语（爱尔兰）" },
			"ja-JP": { locale: "ja-JP", countryCode: "JP", xAppleILocale: "ja_JP", label: "日语（日本）" },
			"ko-KR": { locale: "ko-KR", countryCode: "KR", xAppleILocale: "ko_KR", label: "韩语（韩国）" },
		},
	};

	/**
	 * 按 Brand 的用户预设返回改写后的 URL。
	 * Return a rewritten URL using the Brand's user preset.
	 * @param {URL|string} url - 当前请求 URL / Current request URL.
	 * @param {Object} Settings - 当前用户设置 / Current user settings.
	 * @param {string} Brand - 已登记的 Brand 别名或 Default / Registered Brand alias or Default.
	 * @param {Object} Configs - database 中的固定配置 / Static configurations from the database.
	 * @param {Object|undefined} headers - 当前请求头；仅同步已有的 X-Apple-I-Locale / Current request headers; only an existing X-Apple-I-Locale is synchronized.
	 * @returns {URL} 改写后的新 URL 对象；有效预设同时更新对应语言头 / Rewritten URL object; valid presets also update the corresponding language header.
	 */
	static SetLocale(url, Settings, Brand, Configs, headers) {
		url = new URL(url.toString());
		let Preset = Settings.Locale?.[Brand];
		switch (Preset) {
			case "INHERIT":
				Preset = Settings.Locale.Default;
				break;
		}
		switch (Preset) {
			case "AUTO":
				break;
			default: {
				const Locale = RedirectBrand.#Config.Locale[Preset];
				switch (Locale) {
					case undefined:
						Console.warn(`Unknown Locale: ${Preset}`);
						break;
					default: {
						const CountryCode = Locale.countryCode;
						const Storefront = Configs.Storefront[CountryCode];
						url.searchParams.set("locale", Locale.locale);
						for (const key of Object.keys(headers ?? {})) if (key.toLowerCase() === "x-apple-i-locale") headers[key] = Locale.xAppleILocale;
						switch (Storefront) {
							case undefined:
								Console.warn(`Unknown CountryCode: ${CountryCode}`);
								break;
							default:
								url.searchParams.set("sf", Storefront);
								if (url.searchParams.has("sfh")) url.searchParams.set("sfh", url.searchParams.get("sfh").replace(/\d{6}/, Storefront));
								if (url.searchParams.has("region")) url.searchParams.set("region", CountryCode);
								if (url.searchParams.has("country")) url.searchParams.set("country", CountryCode);
								break;
						}
						break;
					}
				}
				break;
			}
		}
		Console.info(`Brand = ${Brand}, Preset = ${Preset}`);
		return url;
	}

	/**
	 * 生成供参数构造器使用的 Locale 选项。
	 * Generate Locale options for the arguments builder.
	 * @returns {{key: string, label: string}[]} 新建的选项数组 / Newly allocated option array.
	 */
	static LocaleOptions() {
		return Object.entries(RedirectBrand.#Config.Locale).map(([key, value]) => ({ key, label: value.label }));
	}
}
