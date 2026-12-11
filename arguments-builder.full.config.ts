import { type ArgumentItem, defineConfig } from "@nsnanocat/arguments-builder";
import RedirectBrand from "./src/class/RedirectBrand.mjs";
import database from "./src/function/database.mjs";

export const output = {
	surge: {
		path: "./dist/iRingo.TVKit.sgmodule",
		transformEgern: {
			enable: true,
			path: "./dist/iRingo.TVKit.yaml",
		},
	},
	loon: {
		path: "./dist/iRingo.TVKit.plugin",
	},
	customItems: [
		{
			path: "./dist/iRingo.TVKit.snippet",
			template: "./template/quantumultx.handlebars",
		},
		{
			path: "./dist/iRingo.TVKit.stoverride",
			template: "./template/stash.handlebars",
		},
		{
			path: "./dist/iRingo.TVKit.srmodule",
			template: "./template/shadowrocket.handlebars",
		},
	],
	dts: { isExported: true, path: "./src/types.d.ts" },
	boxjsSettings: {
		path: "./template/boxjs.settings.json",
		scope: "@iRingo.TVKit.Settings",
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

const localeOptions = [{ key: "AUTO", label: "自动（保留 App 语言与地区）" }, ...RedirectBrand.LocaleOptions()];

const brandLocaleOptions = [{ key: "INHERIT", label: "跟随默认语言与地区" }, ...localeOptions];

const localeNames: Record<string, string> = {
	Default: "默认",
	AppleTV: "Apple TV",
	F1: "F1",
	MLS: "MLS",
	MLB: "MLB",
	Netflix: "Netflix",
};

export const locales: ArgumentItem[] = Object.entries(database.TV.Settings.Locale).map(([key, defaultValue]) => ({
	key: `Locale.${key}`,
	name: `[地区] ${localeNames[key]} 语言与地区`,
	type: "string",
	defaultValue,
	options: key === "Default" ? localeOptions : brandLocaleOptions,
	description: key === "Default" ? "选择非品牌及无法识别品牌请求的语言与地区；AUTO 保留原请求。" : "选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。",
}));

const brands: ArgumentItem = {
	key: "Brands",
	name: "启用的品牌",
	type: "array",
	boxJsType: "checkboxes",
	defaultValue: database.TV.Settings.Brands,
	options: [
		{ key: "AppleTV", label: "Apple TV" },
		{ key: "F1", label: "F1（一级方程式赛车）" },
		{ key: "MLS", label: "MLS（Major League Soccer）" },
		{ key: "Lumen", label: "Lumen" },
	],
	description: "选择要注入的品牌，多个值以逗号分隔；自动选择注入位置，保留原站已有导航与卡片。",
};

export const lumenKey: ArgumentItem = {
	key: "LumenKey",
	name: "[Lumen] 搜索鉴权 X-Lumen-Key",
	type: "string",
	defaultValue: database.TV.Settings.LumenKey,
	description: "可选，填写 Lumen 官方模块中 X-Lumen-Key 的值；留空时跳过 Lumen 影视搜索，不影响频道入口。",
};

export const args: ArgumentItem[] = [...publicArgs, locales[0], lumenKey, storage, logLevel];
export const argsFull: ArgumentItem[] = [...publicArgs, ...locales.filter(({ key }) => !["Locale.MLB", "Locale.Netflix"].includes(key)), brands, lumenKey, storage, logLevel];

export default defineConfig({ output, args: argsFull });
