import { type ArgumentItem, defineConfig } from "@nsnanocat/arguments-builder";
import database from "./src/function/database.mjs";

export const output = {
	surge: {
		path: "./dist/iRingo.TV.sgmodule",
		transformEgern: {
			enable: true,
			path: "./dist/iRingo.TV.yaml",
		},
	},
	loon: {
		path: "./dist/iRingo.TV.plugin",
	},
	customItems: [
		{
			path: "./dist/iRingo.TV.snippet",
			template: "./template/quantumultx.handlebars",
		},
		{
			path: "./dist/iRingo.TV.stoverride",
			template: "./template/stash.handlebars",
		},
		{
			path: "./dist/iRingo.TV.srmodule",
			template: "./template/shadowrocket.handlebars",
		},
	],
	dts: { isExported: true, path: "./src/types.d.ts" },
	boxjsSettings: {
		path: "./template/boxjs.settings.json",
		scope: "@iRingo.TV.Settings",
	},
};

export const publicArgs: ArgumentItem[] = [
	{
		key: "ThirdParty",
		name: "启用第三方 App 与 TV app 关联功能",
		defaultValue: false,
		type: "boolean",
		description: "是否将桌面版/macOS版/app版等平台的 TV app 转换至 iPad 版，以启用第三方 App 与 TV app 关联功能(如: Disney+, Prime Video 等)。",
	},
	{
		key: "isWorkaroundSSLPinning",
		name: "启用绕过 SSL 证书固定校验",
		defaultValue: true,
		type: "boolean",
		description: "是否绕过播放列表所使用域名的证书固定校验功能，从而恢复对DualSubs的双语字幕支持。",
	},
];

export const logLevel: ArgumentItem = {
	key: "LogLevel",
	name: "[调试] 日志等级",
	type: "string",
	defaultValue: "WARN",
	description: "选择脚本日志的输出等级，低于所选等级的日志将全部输出。",
	options: [
		{ key: "OFF", label: "🔴 关闭" },
		{ key: "ERROR", label: "❌ 错误" },
		{ key: "WARN", label: "⚠️ 警告" },
		{ key: "INFO", label: "ℹ️ 信息" },
		{ key: "DEBUG", label: "🅱️ 调试" },
		{ key: "ALL", label: "全部" },
	],
};

export const storage: ArgumentItem = {
	key: "Storage",
	name: "[储存] 配置类型",
	defaultValue: database.Default.Settings.Storage,
	type: "string",
	exclude: ["boxjs"],
	options: [
		{ key: "Argument", label: "优先使用 $argument，其次使用 PersistentStore (BoxJs)，最后使用 database.mjs 的默认配置" },
		{ key: "PersistentStore", label: "优先使用 PersistentStore (BoxJS)，其次使用 $argument，最后使用 database.mjs 的默认配置" },
		{ key: "database", label: "只使用脚本内置默认配置" },
	],
	description: "默认使用 PersistentStore，配置优先级为 database -> $argument -> PersistentStore (BoxJS)；选择 Argument 时为 database -> PersistentStore (BoxJS) -> $argument。",
};

export const locale: ArgumentItem = {
	key: "Locale",
	name: "语言",
	type: "string",
	defaultValue: database.TV.Settings.Locale,
	options: [
		{ key: "AUTO", label: "自动（跟随 App 语言）" },
		{ key: "zh-Hans", label: "简体中文" },
		{ key: "zh-Hant", label: "繁体中文" },
		{ key: "yue-Hant", label: "粤语（繁体）" },
		{ key: "en-US", label: "英语（美国）" },
		{ key: "en-GB", label: "英语（英国）" },
		{ key: "en-AU", label: "英语（澳大利亚）" },
		{ key: "en-CA", label: "英语（加拿大）" },
		{ key: "ja-JP", label: "日语" },
		{ key: "ko-KR", label: "韩语" },
	],
	description: "选择 UTS 接口返回内容的语言。AUTO 保留 App 生成的语言参数和请求头，跟随 App 语言设置。",
};

const brands: ArgumentItem = {
	key: "Brands",
	name: "启用的品牌",
	type: "array",
	boxJsType: "checkboxes",
	defaultValue: database.TV.Settings.Brands,
	options: [
		{ key: "F1", label: "F1（一级方程式赛车）" },
		{ key: "MLS", label: "MLS（Major League Soccer）" },
		{ key: "MLB", label: "MLB（Friday Night Baseball）" },
		{ key: "Lumen", label: "Lumen" },
	],
	description: "选择要注入的品牌，多个值以逗号分隔；自动选择注入位置，保留原站已有导航与卡片。",
};

export const lumenKey: ArgumentItem = {
	key: "LumenKey",
	name: "[Lumen] 搜索鉴权 X-Lumen-Key",
	type: "string",
	defaultValue: database.TV.Settings.LumenKey,
	description: "可选，填写 Lumen 官方模块中 X-Lumen-Key 的值；留空时跳过搜索中的 Lumen 频道入口与影视结果。",
};

export const countryOptions = [
	{ key: "AUTO", label: "自动（保留原请求地区）" },
	{ key: "CN", label: "中国大陆" },
	{ key: "HK", label: "中国香港" },
	{ key: "TW", label: "中国台湾" },
	{ key: "SG", label: "新加坡" },
	{ key: "US", label: "美国" },
	{ key: "JP", label: "日本" },
	{ key: "AU", label: "澳大利亚" },
	{ key: "GB", label: "英国" },
	{ key: "KR", label: "韩国" },
	{ key: "CA", label: "加拿大" },
	{ key: "IE", label: "爱尔兰" },
];

const countryNames: Record<string, string> = {
	Configs: "配置文件",
	Settings: "用户设置",
	View: "内容详情地区优先级",
	WatchNow: "主页",
	Channels: "频道与 App",
	Originals: "Apple TV+",
	Sports: "体育节目",
	Kids: "儿童",
	Store: "商店",
	Movies: "电影",
	TV: "电视节目",
	Persons: "人物",
	Search: "搜索",
	Others: "其他",
};

export const countries: ArgumentItem[] = Object.entries(countryNames).map(([key, name]) => ({
	key: `CountryCode.${key}`,
	name: `[${name}] 国家或地区代码`,
	type: key === "View" ? "array" : "string",
	defaultValue: key === "View" ? database.TV.Settings.CountryCode.View.join(",") : database.TV.Settings.CountryCode[key as keyof typeof database.TV.Settings.CountryCode],
	...(key === "View" ? { boxJsType: "text" as const, description: "按优先顺序填写地区代码，以逗号分隔，默认 SG,TW。" } : { options: countryOptions, description: "选择此分类请求使用的国家或地区；AUTO 保留原值。" }),
}));

export const args: ArgumentItem[] = [...publicArgs, locale, lumenKey, storage, logLevel];
export const argsFull: ArgumentItem[] = [...publicArgs, locale, brands, lumenKey, ...countries, storage, logLevel];

export default defineConfig({ output, args: argsFull });
