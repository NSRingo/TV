import assert from "node:assert/strict";
import test from "node:test";
import RedirectBrand from "../src/class/RedirectBrand.mjs";
import database from "../src/function/database.mjs";

test("RedirectBrand returns a new URL with the selected locale, region and storefront", () => {
	const input = new URL("https://uts-api.itunes.apple.com/uts/v3/canvases/Channels/tvs.sbd.241000?locale=zh-Hant&sf=143470&sfh=143470-18,33&region=TW&country=TW&foo=bar");
	const Settings = { ...database.TV.Settings, Locale: { ...database.TV.Settings.Locale, F1: "zh-Hans-US" } };
	const headers = { "X-Apple-I-Locale": "zh-Hant_TW" };
	const actual = RedirectBrand.SetLocale(input, Settings, "F1", database.Default.Configs, headers);
	assert.notEqual(actual, input);
	assert.equal(actual.searchParams.get("locale"), "zh-Hans");
	assert.equal(actual.searchParams.get("sf"), "143441");
	assert.equal(actual.searchParams.get("sfh"), "143441-18,33");
	assert.equal(actual.searchParams.get("region"), "US");
	assert.equal(actual.searchParams.get("country"), "US");
	assert.equal(actual.searchParams.get("foo"), "bar");
	assert.equal(headers["X-Apple-I-Locale"], "zh-Hans_US");
	assert.equal(input.toString(), "https://uts-api.itunes.apple.com/uts/v3/canvases/Channels/tvs.sbd.241000?locale=zh-Hant&sf=143470&sfh=143470-18,33&region=TW&country=TW&foo=bar");
});

test("RedirectBrand handles AUTO, INHERIT and unknown presets without early exits", () => {
	const input = new URL("https://uts-api.itunes.apple.com/uts/v3/shows/example?locale=ja-JP&sf=143462");
	for (const [Preset, expected] of [
		["AUTO", "ja-JP"],
		["INHERIT", "zh-Hant"],
		["unknown", "ja-JP"],
	]) {
		const Settings = { ...database.TV.Settings, Locale: { ...database.TV.Settings.Locale, Default: "zh-Hant-TW", F1: Preset } };
		const headers = { "x-apple-i-locale": "ja_JP" };
		const actual = RedirectBrand.SetLocale(input, Settings, "F1", database.Default.Configs, headers);
		assert.notEqual(actual, input);
		assert.equal(actual.searchParams.get("locale"), expected);
		assert.equal(actual.searchParams.get("sf"), Preset === "INHERIT" ? "143470" : "143462");
		assert.equal(headers["x-apple-i-locale"], Preset === "INHERIT" ? "zh-Hant_TW" : "ja_JP");
	}
});

test("RedirectBrand handles request URLs without response region helpers", () => {
	assert.equal(RedirectBrand.Region, undefined);
	assert.equal(RedirectBrand.CountryCode, undefined);
});

test("RedirectBrand exposes fresh preset options without sharing result arrays", () => {
	const first = RedirectBrand.LocaleOptions();
	const second = RedirectBrand.LocaleOptions();
	assert.notEqual(first, second);
	assert.equal(first.find(({ key }) => key === "zh-Hans-US").label, "简体中文（美国）");
	assert.equal(first.find(({ key }) => key === "yue-Hant-HK").label, "粤语繁体（中国香港）");
	assert.equal(
		first.some(({ key }) => key === "zh-Hant-HK"),
		false,
	);
	assert.equal(
		first.some(({ key }) => key === "AUTO" || key === "INHERIT"),
		false,
	);
});
