import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ArgumentsBuilder } from "@nsnanocat/arguments-builder";
import full, { args, argsFull } from "../arguments-builder.full.config.ts";
import dev from "../arguments-builder.dev.config.ts";
import release from "../arguments-builder.release.config.ts";
import rewrite from "../arguments-builder.rewrite.config.ts";
import database from "../src/function/database.mjs";

test("release stays compact while main and dev expose their respective database settings", () => {
	assert.deepEqual(
		args.map(arg => arg.key),
		["ThirdParty", "isWorkaroundSSLPinning", "Locale", "LumenKey", "Storage", "LogLevel"],
	);
	assert.deepEqual(release.args, args);
	assert.deepEqual(full.args, argsFull);
	for (const argumentsList of [full.args, dev.args]) assert.deepEqual(argumentsList.find(arg => arg.key === "Brands").defaultValue, database.TV.Settings.Brands);
	for (const [key, value] of Object.entries(database.TV.Settings.CountryCode)) {
		const expected = key === "View" ? value.join(",") : value;
		assert.deepEqual(dev.args.find(arg => arg.key === `CountryCode.${key}`).defaultValue, expected);
		if (key !== "Netflix") assert.deepEqual(full.args.find(arg => arg.key === `CountryCode.${key}`).defaultValue, expected);
	}
	assert.equal(database.Default.Settings.Storage, "PersistentStore");
	for (const config of [release, full, dev]) assert.equal(config.args.find(arg => arg.key === "Storage").defaultValue, database.Default.Settings.Storage);
});

test("language defaults to AUTO across release, full, dev and BoxJs settings", () => {
	assert.equal(database.TV.Settings.Locale, "AUTO");
	for (const config of [release, full, dev]) {
		const locale = config.args.find(({ key }) => key === "Locale");
		assert.equal(locale.defaultValue, "AUTO");
		assert.equal(locale.options[0].key, "AUTO");
	}
	const settings = new ArgumentsBuilder({ args: argsFull }).buildBoxJsSettings("@iRingo.TV.Settings");
	assert.equal(settings.find(({ id }) => id === "@iRingo.TV.Settings.Locale").val, "AUTO");
});

test("only dev exposes the Netflix country setting with US as its default", () => {
	const argument = dev.args.find(({ key }) => key === "CountryCode.Netflix");
	assert.equal(argument.name, "[Netflix] 国家或地区代码");
	assert.equal(argument.defaultValue, "US");
	assert.equal(argument.options[0].key, "AUTO");
	assert.equal(argsFull.some(({ key }) => key === "CountryCode.Netflix"), false);
	const setting = new ArgumentsBuilder({ args: dev.args }).buildBoxJsSettings("@iRingo.TV.Settings").find(({ id }) => id === "@iRingo.TV.Settings.CountryCode.Netflix");
	assert.equal(setting.val, "US");
	assert.equal(setting.type, "selects");
	assert.equal(new ArgumentsBuilder({ args: argsFull }).buildBoxJsSettings("@iRingo.TV.Settings").some(({ id }) => id === "@iRingo.TV.Settings.CountryCode.Netflix"), false);
});

test("Lumen search authentication is optional and exposed across all settings", () => {
	for (const config of [release, full, dev]) {
		const argument = config.args.find(({ key }) => key === "LumenKey");
		assert.equal(argument.type, "string");
		assert.equal(argument.defaultValue, "");
		assert.equal(new ArgumentsBuilder({ args: config.args }).buildBoxJsSettings("@iRingo.TV.Settings").find(({ id }) => id.endsWith(".LumenKey")).val, "");
	}
});

test("main BoxJs keys and defaults are generated from the main parameter set", () => {
	const settings = new ArgumentsBuilder({ args: argsFull }).buildBoxJsSettings("@iRingo.TV.Settings");
	assert.equal(
		settings.some(item => item.id.endsWith(".Storage")),
		false,
	);
	assert.equal(
		settings.every(item => item.id.startsWith("@iRingo.TV.Settings.")),
		true,
	);
	assert.deepEqual(settings.find(item => item.id.endsWith(".Brands")).val, database.TV.Settings.Brands);
	assert.deepEqual(settings.find(item => item.id.endsWith(".CountryCode.View")).val, "SG,TW");
});

test("argument-only Storage stays out of dev BoxJs", () => {
	const devSettings = new ArgumentsBuilder({ args: dev.args }).buildBoxJsSettings("@iRingo.TV.Settings");
	assert.equal(devSettings.some(item => item.id.endsWith(".Storage")), false);
});

test("dev offers Netflix while main keeps the other brand choices and both retire Tabs", () => {
	assert.deepEqual(
		dev.args.find(({ key }) => key === "Brands").options.map(({ key }) => key),
		["F1", "MLS", "MLB", "Lumen", "Netflix"],
	);
	assert.deepEqual(
		argsFull.find(({ key }) => key === "Brands").options.map(({ key }) => key),
		["F1", "MLS", "MLB", "Lumen"],
	);
	for (const config of [release, full, dev])
		assert.equal(
			config.args.some(({ key }) => key === "Tabs"),
			false,
		);
	for (const argumentsList of [argsFull, dev.args]) {
		const settings = new ArgumentsBuilder({ args: argumentsList }).buildBoxJsSettings("@iRingo.TV.Settings");
		assert.equal(settings.find(({ id }) => id.endsWith(".Brands")).items.find(({ key }) => key === "MLS").label, "MLS（Major League Soccer）");
		assert.equal(
			settings.some(({ id }) => id.endsWith(".Tabs")),
			false,
		);
	}
});

test("Rewrite endpoints use the TV deployment target and preserve paths and query strings", () => {
	assert.equal(rewrite.args[0].defaultValue, "tvkit-crv.pages.dev");
	assert.deepEqual(
		rewrite.args[0].options.map(option => option.key),
		["tvkit-crv.pages.dev", "dev.tvkit-crv.pages.dev", "tvkit.nanocat.cloud"],
	);
	for (const platform of ["surge", "loon", "shadowrocket", "stash"]) {
		const template = readFileSync(new URL(`../template/${platform}.rewrite.handlebars`, import.meta.url), "utf8");
		for (const input of ["https://uts-api.itunes.apple.com/uts/v3/configurations?sf=143470&pfm=ipad", "https://umc-tempo-api.apple.com/v3/channels/scoreboard?sf=143470"]) {
			const rule = template.split("\n").find(line => line.includes(input.includes("umc-tempo") ? "umc-tempo-api\\." : "uts-api\\.") && line.includes("$1"));
			const tokens = rule.trim().replace(/^- /, "").split(" ");
			const pattern = tokens[0];
			if (platform === "loon") assert.equal(tokens[1], "header");
			const target = tokens[platform === "loon" ? 2 : 1];
			const output = input.replace(new RegExp(pattern), target.replace("\\{{{endpoint}}}", "tvkit-crv.pages.dev"));
			assert.equal(new URL(output).pathname, new URL(input).pathname);
			assert.equal(new URL(output).search, new URL(input).search);
			assert.equal(new URL(output).hostname, "tvkit-crv.pages.dev");
		}
	}
});
