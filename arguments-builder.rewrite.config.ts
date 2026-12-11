import { defineConfig } from "@nsnanocat/arguments-builder";

const endpoint = {
	key: "endpoint",
	name: "[重写] 服务端点",
	defaultValue: "tvkit-crv.pages.dev",
	type: "string" as const,
	options: [
		{ key: "tvkit-crv.pages.dev", label: "首选；直连；无需代理" },
		{ key: "dev.tvkit-crv.pages.dev", label: "开发版" },
		{ key: "tvkit.nanocat.cloud", label: "Worker 版；需要代理" },
	],
};

export default defineConfig({
	args: [endpoint],
	output: {
		surge: {
			path: "./dist/iRingo.TVKit.Rewrite.sgmodule",
			template: "./template/surge.rewrite.handlebars",
			transformEgern: {
				enable: true,
				path: "./dist/iRingo.TVKit.Rewrite.yaml",
			},
		},
		loon: {
			path: "./dist/iRingo.TVKit.Rewrite.lpx",
			template: "./template/loon.rewrite.handlebars",
		},
		customItems: [
			{
				path: "./dist/iRingo.TVKit.Rewrite.srmodule",
				template: "./template/shadowrocket.rewrite.handlebars",
			},
			{
				path: "./dist/iRingo.TVKit.Rewrite.stoverride",
				template: "./template/stash.rewrite.handlebars",
			},
		],
	},
});
