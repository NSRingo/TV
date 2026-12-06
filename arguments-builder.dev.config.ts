import { type ArgumentItem, defineConfig } from "@nsnanocat/arguments-builder";
import database from "./src/function/database.mjs";
import { countries, countryOptions, locale, logLevel, lumenKey, publicArgs, storage } from "./arguments-builder.full.config.ts";

const devBrands: ArgumentItem = {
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
		{ key: "Netflix", label: "Netflix" },
	],
	description: "选择要注入的品牌，多个值以逗号分隔；自动选择注入位置，保留原站已有导航与卡片。",
};

const netflixCountry: ArgumentItem = {
	key: "CountryCode.Netflix",
	name: "[Netflix] 国家或地区代码",
	type: "string",
	defaultValue: database.TV.Settings.CountryCode.Netflix,
	options: countryOptions,
	description: "选择此分类请求使用的国家或地区；AUTO 保留原值。",
};

const devArgs: ArgumentItem[] = [...publicArgs, locale, devBrands, lumenKey, ...countries, netflixCountry, storage, logLevel];

export default defineConfig({
	output: {
		dts: { isExported: true, path: "./src/types.d.ts" },
		surge: {
			path: "./dist/iRingo.TV.dev.sgmodule",
			template: "./template/surge.dev.handlebars",
			transformEgern: {
				enable: true,
				path: "./dist/iRingo.TV.dev.yaml",
			},
		},
		loon: {
			path: "./dist/iRingo.TV.dev.plugin",
			template: "./template/loon.dev.handlebars",
		},
		customItems: [
			{
				path: "./dist/iRingo.TV.dev.snippet",
				template: "./template/quantumultx.dev.handlebars",
			},
			{
				path: "./dist/iRingo.TV.dev.stoverride",
				template: "./template/stash.dev.handlebars",
			},
			{
				path: "./dist/iRingo.TV.dev.srmodule",
				template: "./template/shadowrocket.dev.handlebars",
			},
		],
		boxjsSettings: {
			path: "./dist/iRingo.TV.dev.boxjs.json",
			scope: "@iRingo.TV.Settings",
		},
	},
	args: devArgs,
});
