import { type ArgumentItem, defineConfig } from "@nsnanocat/arguments-builder";
import { locales, logLevel, lumenKey, publicArgs, storage } from "./arguments-builder.full.config.ts";
import database from "./src/function/database.mjs";

const devBrands: ArgumentItem = {
	key: "Brands",
	name: "启用的品牌",
	type: "array",
	boxJsType: "checkboxes",
	defaultValue: database.TV.Settings.Brands,
	options: [
		{ key: "AppleTV", label: "Apple TV" },
		{ key: "F1", label: "F1（一级方程式赛车）" },
		{ key: "MLS", label: "MLS（Major League Soccer）" },
		{ key: "MLB", label: "MLB（Friday Night Baseball）" },
		{ key: "Lumen", label: "Lumen" },
		{ key: "Netflix", label: "Netflix" },
	],
	description: "选择要注入的品牌，多个值以逗号分隔；自动选择注入位置，保留原站已有导航与卡片。",
};

const devArgs: ArgumentItem[] = [...publicArgs, ...locales, devBrands, lumenKey, storage, logLevel];

export default defineConfig({
	output: {
		dts: { isExported: true, path: "./src/types.d.ts" },
		surge: {
			path: "./dist/iRingo.TVKit.dev.sgmodule",
			template: "./template/surge.dev.handlebars",
			transformEgern: {
				enable: true,
				path: "./dist/iRingo.TVKit.dev.yaml",
			},
		},
		loon: {
			path: "./dist/iRingo.TVKit.dev.plugin",
			template: "./template/loon.dev.handlebars",
		},
		customItems: [
			{
				path: "./dist/iRingo.TVKit.dev.snippet",
				template: "./template/quantumultx.dev.handlebars",
			},
			{
				path: "./dist/iRingo.TVKit.dev.stoverride",
				template: "./template/stash.dev.handlebars",
			},
			{
				path: "./dist/iRingo.TVKit.dev.srmodule",
				template: "./template/shadowrocket.dev.handlebars",
			},
		],
		boxjsSettings: {
			path: "./dist/iRingo.TVKit.dev.boxjs.json",
			scope: "@iRingo.TVKit.Settings",
		},
	},
	args: devArgs,
});
