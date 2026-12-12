import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Console, qs, Storage } from "@nsnanocat/util";
import database from "../src/function/database.mjs";
import setENV from "../src/function/setENV.mjs";
import { Request, RequestDev, Response, ResponseDev, ResponseLumen } from "./host.mjs";

const baseline = JSON.parse(readFileSync(new URL("fixtures/runtime-baseline.json", import.meta.url)));
Console.logLevel = "OFF";

for (const [variant, processRequest] of [
	["release", Request],
	["dev", RequestDev],
]) {
	test(`${variant}: UTS requests remove conditional ETag headers without changing the request body`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const [method, path] of [
			["GET", "/uts/v3/canvases/Roots/tahoma_watchnow"],
			["GET", "/uts/v3/user/settings"],
			["POST", "/uts/v3/configurations"],
		]) {
			for (const header of ["If-None-Match", "if-none-match"]) {
				const request = { method, url: `https://uts-api.itunes.apple.com${path}?caller=wlk&pfm=atv&sf=143470&v=101`, headers: { "Content-Type": "application/json", "Accept-Language": "zh-Hant", [header]: "cached-uts-response" }, ...(method === "POST" ? { body: '{"featureFlags":{}}' } : {}), $argument: "LogLevel=OFF" };
				const originalBody = request.body;
				const { $request } = await processRequest(request);
				assert.deepEqual($request.headers, { "Content-Type": "application/json", "Accept-Language": "zh-Hant" });
				assert.equal($request.body, originalBody);
			}
		}
	});
	test(`${variant}: non-UTS requests preserve conditional ETag headers`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const hostname of ["play.itunes.apple.com", "play-edge.itunes.apple.com", "umc-tempo-api.apple.com"]) {
			const headers = { "If-None-Match": "cached-response", "if-none-match": "cached-response" };
			const { $request } = await processRequest({ method: "GET", url: `https://${hostname}/test`, headers: { ...headers }, $argument: "LogLevel=OFF" });
			assert.deepEqual($request.headers, headers);
		}
	});
}

for (const fixture of baseline.cases) {
	test(`${fixture.variant}: ${fixture.name} ${fixture.phase === "request" ? "preserves client language with routing from" : fixture.name.startsWith("tabs-") ? "preserves upstream navigation with no selected brands from" : "matches"} TV ${baseline.commit.slice(0, 7)}`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		const request = { ...structuredClone(fixture.request), $argument: `${fixture.argument}&Brands=[]&LogLevel=OFF` };
		let actual;
		let expected = structuredClone(fixture.expected);
		if (fixture.phase === "request") {
			// 旧基线的语言和地区覆盖已移除；其余平台路由继续与基线对照。
			// Historical locale and region overrides are retired; compare the remaining platform routing.
			const original = new URL(fixture.request.url);
			for (const key of ["locale", "sf", "sfh", "region", "country"]) {
				if (original.searchParams.has(key)) expected.query[key] = original.searchParams.get(key);
				else delete expected.query[key];
			}
			for (const key of Object.keys(expected.headers ?? {})) {
				if (key.toLowerCase() === "x-apple-store-front") {
					const StoreFront = original.searchParams.get("sf") ?? original.searchParams.get("sfh")?.split("-")[0];
					expected.headers[key] = StoreFront ? fixture.request.headers[key].replace(/\d{6}/, StoreFront) : fixture.request.headers[key];
				}
			}
			if (fixture.request.body !== undefined) expected.body = fixture.request.body;
			const result = await (fixture.variant === "dev" ? RequestDev : Request)(request);
			assert.equal(result.$response, undefined);
			const url = new URL(result.$request.url);
			actual = { origin: url.origin, path: url.pathname, query: Object.fromEntries(url.searchParams), headers: result.$request.headers, ...(result.$request.body !== undefined ? { body: result.$request.body } : {}) };
		} else {
			const response = await (fixture.variant === "dev" ? ResponseDev : Response)(request, structuredClone(fixture.response));
			actual = JSON.parse(response.body);
			if (fixture.name.startsWith("tabs-")) expected = JSON.parse(fixture.response.body);
		}
		assert.deepEqual(actual, expected);
	});
}

for (const [variant, processResponse, origin, path, body, brandId] of [
	["release", Response, "https://uts-api.itunes.apple.com", "/uts/v3/search/landing", { data: { canvas: { shelves: [{ displayType: "brick", isGrid: true, items: [] }] } } }, "tvs.sbd.lumen"],
	["dev", ResponseDev, "https://uts-api.itunes.apple.com", "/uts/v3/configurations", { data: { applicationProps: { tabs: [] } } }, "tvs.sbd.lumen"],
	["lumen", ResponseLumen, "https://www.lumen.ax/api/appletv/v1", "/uts/v3/canvases/Channels/tvs.sbd.lumen", { data: { canvas: { shelves: [] } } }, "tvs.sbd.lumen"],
]) {
	test(`${variant}: response navigation keeps the configured US template across request storefronts`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const query of ["sfh=143470-18,33", "sf=143462&sfh=143470-18,33", "sf=143441", ""]) {
			const request = { url: `${origin}${path}?caller=wlk&pfm=atv&region=TW&v=101&${query}`, method: "POST", headers: {}, $argument: "LogLevel=OFF" };
			const result = await processResponse(request, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
			const navigation = JSON.parse(result.body).data.channels[brandId].url;
			if (variant === "lumen") assert.equal(navigation, "https://tv.apple.com/us/channel/lumen/tvs.sbd.lumen?ctx_brand=tvs.sbd.lumen", query);
			else assert.equal(new URL(navigation).pathname.split("/")[1], "us", query);
		}
	});
}

test("dev supplies Lumen brand context from the first entry through Lumen search results", async t => {
	t.mock.method(Storage, "getItem", () => ({}));
	const channelURL = "https://tv.apple.com/us/channel/lumen/tvs.sbd.lumen";
	const movieURL = "https://tv.apple.com/us/movie/lumen-1580066/umc.cmc.lumen1580066";
	const otherURL = "https://tv.apple.com/us/movie/other/umc.cmc.other";
	const body = {
		data: {
			channels: { "tvs.sbd.lumen": { id: "tvs.sbd.lumen", url: channelURL, universalLinks: [channelURL] } },
			canvas: {
				shelves: [{
					items: [
						{ id: "tvs.sbd.lumen", url: channelURL },
						{ id: "umc.cmc.lumen1580066", url: movieURL },
						{ id: "umc.cmc.other", url: otherURL, images: { shelfItemImage: { url: "https://images.example.test/other.png" } } },
					],
				}],
			},
		},
	};
	const request = { url: "https://uts-api.itunes.apple.com/uts/v3/search?pfm=desktop&v=101", headers: {}, $argument: "LogLevel=OFF" };
	const response = { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
	const actual = JSON.parse((await ResponseDev(request, response)).body);
	assert.equal(actual.data.channels["tvs.sbd.lumen"].url, `${channelURL}?ctx_brand=tvs.sbd.lumen`);
	assert.deepEqual(actual.data.channels["tvs.sbd.lumen"].universalLinks, [`${channelURL}?ctx_brand=tvs.sbd.lumen`]);
	assert.equal(actual.data.canvas.shelves[0].items[0].url, `${channelURL}?ctx_brand=tvs.sbd.lumen`);
	assert.equal(actual.data.canvas.shelves[0].items[1].url, `${movieURL}?ctx_brand=tvs.sbd.lumen`);
	assert.equal(actual.data.canvas.shelves[0].items[2].url, otherURL);
	assert.equal(actual.data.canvas.shelves[0].items[2].images.shelfItemImage.url, "https://images.example.test/other.png");
	assert.deepEqual(JSON.parse((await ResponseDev(request, response)).body), actual);
	const nonSearchResponse = { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
	const nonSearch = JSON.parse((await ResponseDev({ ...request, url: "https://uts-api.itunes.apple.com/uts/v3/canvases/Roots/tahoma_watchnow?pfm=desktop&v=101" }, nonSearchResponse)).body);
	assert.equal(nonSearch.data.canvas.shelves[0].items[0].url, `${channelURL}?ctx_brand=tvs.sbd.lumen`);
	assert.equal(nonSearch.data.canvas.shelves[0].items[1].url, movieURL);
});

test("Storage precedence merges nested settings and preserves database defaults", t => {
	t.mock.method(Storage, "getItem", () => ({ TV: { Settings: { ThirdParty: false, Locale: { F1: "zh-Hant-TW" } } } }));
	const original = JSON.stringify(database);
	globalThis.$argument = qs.parse("ThirdParty=true&Locale.F1=zh-Hans-US&LogLevel=OFF");
	const persistent = setENV("iRingo", "TV", database).Settings;
	assert.equal(persistent.ThirdParty, false);
	assert.equal(persistent.Storage, "PersistentStore");
	assert.equal(persistent.Locale.F1, "zh-Hant-TW");
	assert.equal(persistent.Locale.MLS, "INHERIT");
	globalThis.$argument = qs.parse("Storage=Argument&ThirdParty=true&Locale.F1=zh-Hans-US&LogLevel=OFF");
	const argument = setENV("iRingo", "TV", database).Settings;
	assert.equal(argument.ThirdParty, true);
	assert.equal(argument.Locale.F1, "zh-Hans-US");
	globalThis.$argument = qs.parse("Storage=database&ThirdParty=true&Locale.F1=zh-Hans-US");
	const defaults = setENV("iRingo", "TV", database).Settings;
	assert.equal(defaults.ThirdParty, false);
	assert.equal(defaults.Storage, "PersistentStore");
	assert.equal(defaults.Locale.F1, "en-US");
	assert.equal(JSON.stringify(database), original);
});

test("setENV resolves brand names into IDs without selecting ordinary navigation", t => {
	t.mock.method(Storage, "getItem", () => ({}));
	const original = JSON.stringify(database);
	globalThis.$argument = qs.parse("Brands=AppleTV,F1,MLS,MLB,Lumen,Netflix,WatchNow,Sports,Store,Movies,TV,ChannelsAndApps,Library,Search&LogLevel=OFF");
	const { Settings } = setENV("iRingo", "TV", database);
	assert.deepEqual(Settings.Brands, ["tvs.sbd.4000", "tvs.sbd.241000", "tvs.sbd.7000", "edt.item.62327df1-6874-470e-98b2-a5bbeac509a2", "tvs.sbd.lumen", "tvs.sbd.9000"]);
	assert.equal(JSON.stringify(database), original);
});

test("stored brand names become request-local IDs while argument precedence remains intact", t => {
	const stored = { TV: { Settings: { Brands: ["F1", "MLS"] } } };
	t.mock.method(Storage, "getItem", () => stored);
	globalThis.$argument = qs.parse("Brands=MLB&LogLevel=OFF");
	const persistent = setENV("iRingo", "TV", database).Settings;
	assert.deepEqual(persistent.Brands, ["tvs.sbd.241000", "tvs.sbd.7000"]);
	globalThis.$argument = qs.parse("Storage=Argument&Brands=MLB&LogLevel=OFF");
	const argument = setENV("iRingo", "TV", database).Settings;
	assert.deepEqual(argument.Brands, ["edt.item.62327df1-6874-470e-98b2-a5bbeac509a2"]);
	assert.deepEqual(stored.TV.Settings.Brands, ["F1", "MLS"]);
});

test("retired Tabs settings do not select brands", t => {
	t.mock.method(Storage, "getItem", () => ({ TV: { Settings: { Tabs: ["Originals", "MLS"], Brands: [] } } }));
	globalThis.$argument = qs.parse("Tabs=F1,Sports&LogLevel=OFF");
	assert.deepEqual(setENV("iRingo", "TV", database).Settings.Brands, []);
});

test("empty BoxJs and argument arrays disable brand injection with normal Storage precedence", t => {
	for (const stored of [{ Brands: [] }, JSON.stringify({ Brands: [] })]) {
		t.mock.method(Storage, "getItem", () => ({ TV: { Settings: stored } }));
		globalThis.$argument = qs.parse("Brands=F1&LogLevel=OFF");
		assert.deepEqual(setENV("iRingo", "TV", database).Settings.Brands, []);
		globalThis.$argument = qs.parse("Storage=Argument&Brands=F1&LogLevel=OFF");
		assert.deepEqual(setENV("iRingo", "TV", database).Settings.Brands, ["tvs.sbd.241000"]);
		globalThis.$argument = { Storage: "Argument", Brands: [], LogLevel: "OFF" };
		assert.deepEqual(setENV("iRingo", "TV", database).Settings.Brands, []);
		globalThis.$argument = { Storage: "database", Brands: [], LogLevel: "OFF" };
		assert.deepEqual(setENV("iRingo", "TV", database).Settings.Brands, ["tvs.sbd.4000", "tvs.sbd.241000", "tvs.sbd.7000", "tvs.sbd.lumen"]);
	}
});

test("successive settings do not leak to subsequent calls", t => {
	t.mock.method(Storage, "getItem", () => ({}));
	globalThis.$argument = qs.parse("Brands=MLB&Locale.F1=zh-Hans-US&LogLevel=OFF");
	const first = setENV("iRingo", "TV", database).Settings;
	assert.deepEqual(first.Brands, ["edt.item.62327df1-6874-470e-98b2-a5bbeac509a2"]);
	assert.equal(first.Locale.F1, "zh-Hans-US");
	first.Locale.F1 = "yue-Hant-HK";
	globalThis.$argument = qs.parse({ LogLevel: "OFF" });
	const second = setENV("iRingo", "TV", database).Settings;
	assert.deepEqual(
		second.Brands,
		database.TV.Settings.Brands.flatMap(brand => database.TV.Configs.Brand[brand]),
	);
	assert.equal(second.Locale.F1, "en-US");
});

test("LumenKey follows normal settings precedence", t => {
	t.mock.method(Storage, "getItem", () => ({ TV: { Settings: { LumenKey: "stored-key" } } }));
	const argument = new URLSearchParams({ LumenKey: "argument+key=", LogLevel: "OFF" });
	globalThis.$argument = qs.parse(argument.toString());
	assert.equal(setENV("iRingo", "TV", database).Settings.LumenKey, "stored-key");
	argument.set("Storage", "Argument");
	globalThis.$argument = qs.parse(argument.toString());
	assert.equal(setENV("iRingo", "TV", database).Settings.LumenKey, "argument+key=");
	argument.set("Storage", "database");
	globalThis.$argument = qs.parse(argument.toString());
	assert.equal(setENV("iRingo", "TV", database).Settings.LumenKey, "");
});
