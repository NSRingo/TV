import assert from "node:assert/strict";
import test from "node:test";
import { Console, Storage } from "@nsnanocat/util";
import { Request, RequestDev } from "./host.mjs";

Console.logLevel = "OFF";

for (const [variant, processRequest] of [
	["release", Request],
	["dev", RequestDev],
]) {
	test(`${variant}: Brand presets map pathname and ctx_brand to final locale, region and storefront`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		const argument = "Locale.Default=AUTO&Locale.AppleTV=zh-Hant-TW&Locale.F1=zh-Hans-US&Locale.MLS=zh-Hant-HK&Locale.Netflix=en-US&LogLevel=OFF";
		for (const [path, locale, sf] of [
			["/uts/v3/canvases/Channels/tvs.sbd.241000?nextToken=10", "zh-Hans", "143441"],
			["/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.241000", "zh-Hans", "143441"],
			["/uts/v3/sporting-events/umc.cse.4mt6exf3jeu6p4didti10cu9j?ctx_brand=tvs.sbd.241000", "zh-Hans", "143441"],
			["/uts/v3/episodes/umc.cmc.6393ujf6topxfv3i5gypovjdi?ctx_brand=tvs.sbd.241000&showId=umc.cmc.2hnyx1493q7mo7xota61hky8w", "zh-Hans", "143441"],
			["/uts/v3/canvases/Channels/tvs.sbd.7000", "zh-Hant", "143463"],
			["/uts/v3/sporting-events/umc.cse.3hlmuuy9ki1z3jy8j40cj6hx?ctx_brand=tvs.sbd.7000", "zh-Hant", "143463"],
			["/uts/v3/shows/umc.cmc.2xeasogpeiwbaegczytrdg1uh?ctx_brand=tvs.sbd.4000", "zh-Hant", "143470"],
			["/uts/v3/shows/umc.cmc.2xeasogpeiwbaegczytrdg1uh/episodes?ctx_brand=tvs.sbd.4000&includeSeasonSummary=true", "zh-Hant", "143470"],
			["/uts/v3/movies/umc.cmc.6svjiemf03726764bsl038sfp?ctx_brand=tvs.sbd.4000,tvs.sbd.4200", "zh-Hant", "143470"],
			["/uts/v3/canvases/Channels/tvs.sbd.9000", "en-US", "143441"],
			["/uts/v3/shows/umc.cmc.3qvhpqcspdkzmwmwyptyj9v0m?ctx_brand=tvs.sbd.9000", "en-US", "143441"],
		]) {
			const url = new URL(path, "https://uts-api.itunes.apple.com");
			url.searchParams.set("sf", "143470");
			url.searchParams.set("sfh", "143470-18,33");
			url.searchParams.set("region", "TW");
			url.searchParams.set("country", "TW");
			const { $request } = await processRequest({ url: url.toString(), headers: { "X-Apple-Store-Front": "143470-18,33" }, $argument: argument });
			const actual = new URL($request.url);
			assert.equal(actual.searchParams.get("locale"), locale, path);
			assert.equal(actual.searchParams.get("sf"), sf, path);
			assert.equal(actual.searchParams.get("sfh"), `${sf}-18,33`, path);
			assert.equal(actual.searchParams.get("region"), sf === "143441" ? "US" : sf === "143463" ? "HK" : "TW", path);
			assert.equal(actual.searchParams.get("country"), sf === "143441" ? "US" : sf === "143463" ? "HK" : "TW", path);
			assert.equal($request.headers["X-Apple-Store-Front"], `${sf}-18,33`, path);
		}
	});

	test(`${variant}: INHERIT follows Default while brand AUTO preserves both original inputs`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const [brandSetting, locale, sf] of [
			["INHERIT", "zh-Hans", "143441"],
			["AUTO", "ja-JP", "143470"],
		]) {
			const { $request } = await processRequest({ url: "https://uts-api.itunes.apple.com/uts/v3/canvases/Channels/tvs.sbd.241000?locale=ja-JP&sf=143470", headers: { "X-Apple-Store-Front": "143470-18,33" }, $argument: `Locale.Default=zh-Hans-US&Locale.F1=${brandSetting}&LogLevel=OFF` });
			const actual = new URL($request.url);
			assert.equal(actual.searchParams.get("locale"), locale);
			assert.equal(actual.searchParams.get("sf"), sf);
			assert.equal($request.headers["X-Apple-Store-Front"], `${sf}-18,33`);
		}
	});

	test(`${variant}: Default covers aggregates, unknown context, league-only context and Lumen`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const path of [
			"/uts/v3/configurations",
			"/uts/v3/channels",
			"/uts/v3/user/settings",
			"/uts/v3/search?searchTerm=Formula%201",
			"/uts/v3/shows/umc.cmc.5qo7t3nngb2vj0m9dxkwebw1o?ctx_agid=abf4558f",
			"/uts/v3/shelves/uts.col.SportsRelated.umc.cse.2jz6b7jfrel4hexpkrud3djp6?ctx_league=umc.csl.3c9plmy5skze52ff5ce24mo4g",
			"/uts/v3/sporting-events/umc.cse.synthetic?ctx_brand=tvs.sbd.synthetic",
			"/uts/v3/canvases/Channels/tvs.sbd.lumen",
		]) {
			const url = new URL(path, "https://uts-api.itunes.apple.com");
			url.searchParams.set("sf", "143470");
			const { $request } = await processRequest({ url: url.toString(), headers: {}, $argument: "Locale.Default=zh-Hans-US&Locale.F1=zh-Hant-HK&LogLevel=OFF" });
			const actual = new URL($request.url);
			assert.equal(actual.searchParams.get("locale"), "zh-Hans", path);
			assert.equal(actual.searchParams.get("sf"), "143441", path);
		}
	});

	test(`${variant}: explicit Default presets apply only to UTS requests`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		const { $request } = await processRequest({ url: "https://play.itunes.apple.com/f1.m3u8", headers: {}, $argument: "Locale.Default=zh-Hant-TW&LogLevel=OFF" });
		assert.equal(new URL($request.url).searchParams.has("locale"), false);
	});

	test(`${variant}: persistent nested Locale settings retain normal storage precedence`, async t => {
		t.mock.method(Storage, "getItem", () => ({ TV: { Settings: { Locale: { Default: "AUTO" } } } }));
		const { $request } = await processRequest({ url: "https://uts-api.itunes.apple.com/uts/v3/user/settings?locale=ja-JP", headers: {}, $argument: "Locale.Default=en-US&LogLevel=OFF" });
		assert.equal(new URL($request.url).searchParams.get("locale"), "ja-JP");
	});
}
