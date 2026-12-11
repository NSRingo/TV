import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Console, Storage } from "@nsnanocat/util";
import InjectBrand from "../src/class/InjectBrand.mjs";
import database from "../src/function/database.mjs";
import { Response, ResponseDev } from "./host.mjs";

const fixture = JSON.parse(readFileSync(new URL("fixtures/us-f1-home.json", import.meta.url)));
const epic = JSON.parse(readFileSync(new URL("fixtures/us-sports-nav.json", import.meta.url)));
const shell = JSON.parse(readFileSync(new URL("fixtures/us-sports-shell.json", import.meta.url)));
const official = fixture.body.data.canvas.shelves[0];
const ids = official.items.map(({ id }) => id);
const anchorId = "uts.col.home-popular-movies";
const options = { pfm: "iphone", settings: { ...database.TV.Settings, Brands: ids } };
const brickOptions = { ...options, settings: { ...options.settings, Brands: [ids[2]] } };
const sportsHeader = shell.header;
const hybrid = { ...shell, items: epic.items };
Console.logLevel = "OFF";

test("sports brick preserves existing row, cards, unknown entries and brand state by reference", () => {
	const shelf = structuredClone(official);
	shelf.custom = { keep: true };
	shelf.nextToken = "shelf-token";
	const extra = { id: "other", type: "Room", url: "https://tv.apple.com/us/room/other" };
	shelf.items.push(extra);
	const items = [...shelf.items];
	const shelves = [shelf];
	const channels = structuredClone(fixture.body.data.channels);
	const f1 = channels[ids[0]];
	f1.isSubscribed = false;
	const before = structuredClone(shelf);
	assert.equal(new InjectBrand(brickOptions).InjectSports(shelves, channels, brickOptions), shelves);
	assert.equal(shelves[0], shelf);
	assert.deepEqual(shelf, before);
	for (const [index, item] of items.entries()) assert.equal(shelf.items[index], item);
	assert.equal(channels[ids[0]], f1);
	assert.equal(channels[ids[0]].isSubscribed, false);
	assert.equal(channels[ids[2]], undefined);
});

for (const missing of ids.slice(0, 2)) {
	test(`Sports profile restores missing ${missing} in native order and shape`, () => {
		const shelf = structuredClone(epic);
		shelf.items = shelf.items.filter(({ id }) => id !== missing);
		const kept = [...shelf.items];
		const channels = {};
		const shelves = [shelf];
		new InjectBrand(options).InjectSports(shelves, channels, options);
		const actual = shelves[0];
		assert.deepEqual(actual.header, sportsHeader);
		assert.deepEqual(actual.items, epic.items);
		for (const item of kept)
			assert.equal(
				actual.items.find(({ id }) => id === item.id),
				item,
			);
		assert.deepEqual(Object.keys(channels), ids.slice(0, 2));
		assert.equal(channels[ids[2]], undefined);
	});
}

test("sports switches control supplementation without removing original cards", () => {
	const shelves = [structuredClone(official)];
	const before = structuredClone(shelves);
	const channels = {};
	new InjectBrand({ settings: { Brands: [] } }).InjectSports(shelves, channels, { ...options, settings: { ...database.TV.Settings, Brands: [] } });
	assert.deepEqual(shelves, before);
	assert.deepEqual(channels, {});
	const missing = [{ id: anchorId, items: [] }];
	new InjectBrand({ settings: { Brands: [] } }).InjectSports(missing, channels, { ...options, settings: { ...options.settings, Brands: [] } });
	assert.equal(missing.length, 1);
	assert.equal(missing[0].id, anchorId);
});

for (const id of ids) {
	test(`single sports selection ${id} creates its row at the popular-movies anchor`, () => {
		const shelves = [{ id: anchorId, items: [] }];
		const channels = {};
		const selected = { ...options.settings, Brands: [id] };
		new InjectBrand({ settings: selected }).InjectSports(shelves, channels, { ...options, settings: selected });
		assert.equal(shelves.length, 2);
		assert.equal(shelves[0].id, id === ids[2] ? official.id : shell.id);
		assert.deepEqual(shelves[0].header, id === ids[2] ? official.header : sportsHeader);
		assert.equal(shelves[1].id, anchorId);
		assert.deepEqual(
			shelves[0].items.map(({ id }) => id),
			[id],
		);
		if (id === ids[2]) assert.deepEqual(channels, {});
		else assert.equal(channels[id].id, id);
	});
}

test("sports selection without a sports row or popular-movies anchor leaves shelves unchanged", () => {
	for (const shelves of [[], [{ id: "unrelated", displayType: "brick", items: [] }]]) {
		const before = structuredClone(shelves);
		const channels = {};
		new InjectBrand(options).InjectSports(shelves, channels, options);
		assert.deepEqual(shelves, before);
		assert.deepEqual(channels, {});
	}
});

test("new sports links keep configured US templates independently of Request locale presets", () => {
	for (const [f1, mls, mlb] of [
		["zh-Hans-US", "yue-Hant-HK", "en-GB"],
		["AUTO", "AUTO", "AUTO"],
	]) {
		const shelves = [{ id: anchorId, items: [] }];
		const channels = {};
		const settings = { ...options.settings, Locale: { Default: "AUTO", F1: f1, MLS: mls, MLB: mlb } };
		new InjectBrand(options).InjectSports(shelves, channels, { pfm: options.pfm, settings });
		for (const item of shelves[0].items) {
			assert.equal(new URL(item.url).pathname.split("/")[1], "us");
			assert.equal(new URL(item.url).searchParams.get("ctx_proot"), "tahoma_watchnow");
		}
		assert.equal(new URL(channels[ids[0]].url).pathname.split("/")[1], "us");
		assert.equal(new URL(channels[ids[1]].url).pathname.split("/")[1], "us");
	}
});

test("one injector keeps the Sports profile independent across responses", () => {
	const injector = new InjectBrand(options);
	const first = [{ id: anchorId, items: [] }];
	injector.InjectSports(first, {}, options);
	first[0].header.title = "changed";
	first[0].cachingPolicy.cache = false;
	first[0].items[0].images.shelfItemImage.width = 1;
	first[0].items[0].intents.push("changed");
	const second = [{ id: anchorId, items: [] }];
	const channels = {};
	injector.InjectSports(second, channels, options);
	assert.deepEqual(second[0], hybrid);
	const once = structuredClone(second);
	injector.InjectSports(second, channels, options);
	assert.deepEqual(second, once);
});

test("F1 and MLS without MLB create the native Sports shell before popular movies", () => {
	const settings = { ...options.settings, Brands: ids.slice(0, 2) };
	const before = { id: "before", items: [] };
	const anchor = { id: anchorId, items: [] };
	const shelves = [before, anchor];
	const channels = {};
	assert.equal(new InjectBrand({ settings }).InjectSports(shelves, channels, { ...options, settings }), shelves);
	assert.deepEqual(shelves[0], before);
	assert.deepEqual(shelves[1], hybrid);
	assert.deepEqual(shelves[2], anchor);
	assert.deepEqual(Object.keys(channels), ids.slice(0, 2));
});

test("existing Sports shell preserves its row, cards, unknown fields and state by reference", () => {
	const shelf = { ...structuredClone(shell), items: structuredClone(epic.items) };
	shelf.custom = { keep: true };
	shelf.nextToken = "shelf-token";
	const extra = { id: "other", type: "Movie" };
	shelf.items.push(extra);
	const items = [...shelf.items];
	const before = structuredClone(shelf);
	before.header = sportsHeader;
	const settings = { ...options.settings, Brands: ids.slice(0, 2) };
	const shelves = [shelf];
	new InjectBrand({ settings }).InjectSports(shelves, {}, { ...options, settings });
	assert.equal(shelves[0], shelf);
	assert.deepEqual(shelf, before);
	for (const item of items)
		assert.equal(
			shelf.items.find(({ id }) => id === item.id),
			item,
		);
});

test("switching between the Sports shell and brick replaces only the framework and retains every existing card", () => {
	const epicState = structuredClone(epic);
	const epicItems = [...epicState.items];
	const before = { id: "before", items: [] };
	const anchor = { id: anchorId, items: [] };
	const shelves = [before, epicState, anchor];
	const channels = {};
	new InjectBrand(brickOptions).InjectSports(shelves, channels, brickOptions);
	assert.equal(shelves.length, 3);
	assert.notEqual(shelves[1], epicState);
	assert.equal(shelves[1].id, official.id);
	assert.equal(shelves[1].displayType, "brick");
	assert.equal(shelves[1].items.length, 3);
	for (const [index, item] of epicItems.entries()) assert.equal(shelves[1].items[index], item);
	assert.equal(shelves[1].items[2].id, ids[2]);
	const brickItems = [...shelves[1].items];
	const settings = { ...options.settings, Brands: ids.slice(0, 2) };
	new InjectBrand({ settings }).InjectSports(shelves, channels, { ...options, settings });
	assert.equal(shelves[1].id, shell.id);
	assert.equal(shelves[1].displayType, "sportsCardLockup");
	assert.deepEqual(shelves[1].header, sportsHeader);
	assert.equal(shelves[1].items.length, 3);
	for (const [index, item] of brickItems.entries()) assert.equal(shelves[1].items[index], item);
	const once = structuredClone(shelves);
	new InjectBrand({ settings }).InjectSports(shelves, channels, { ...options, settings });
	assert.deepEqual(shelves, once);
	assert.deepEqual(shelves[0], before);
	assert.deepEqual(shelves[2], anchor);
});

test("one injector keeps the Sports shell independent across responses", () => {
	const settings = { ...options.settings, Brands: ids.slice(0, 2) };
	const injector = new InjectBrand({ settings });
	const first = [{ id: anchorId, items: [] }];
	injector.InjectSports(first, {}, { ...options, settings });
	first[0].header.title = "changed";
	first[0].header.entity.image.width = 1;
	first[0].header.images.headerImage.width = 1;
	first[0].cachingPolicy.cache = false;
	first[0].items[0].images.shelfItemImage.width = 1;
	first[0].items[0].intents.push("changed");
	const second = [{ id: anchorId, items: [] }];
	injector.InjectSports(second, {}, { ...options, settings });
	assert.deepEqual(second[0], hybrid);
});

for (const [variant, processResponse] of [
	["release", Response],
	["dev", ResponseDev],
]) {
	test(`${variant}: MLB selects the MLB Room without adding F1 or MLS brands`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		const request = { url: "https://uts-api.itunes.apple.com/uts/v3/canvases/Roots/tahoma_watchnow?sf=143470&pfm=atv&v=101", headers: {}, $argument: "Brands=MLB&Locale.MLB=ja-JP&LogLevel=OFF" };
		const body = { data: { canvas: { shelves: [{ id: anchorId, items: [] }] } } };
		const response = await processResponse(request, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
		const actual = JSON.parse(response.body);
		assert.deepEqual(
			actual.data.canvas.shelves[0].items.map(({ id }) => id),
			[ids[2]],
		);
		assert.equal(actual.data.canvas.shelves[0].items[0].type, "Room");
		assert.match(actual.data.canvas.shelves[0].items[0].url, /^https:\/\/tv.apple.com\/us\/room\//);
		assert.equal(actual.data.channels, undefined);
	});

	for (const path of ["/uts/v3/canvases/Roots/watchNow", "/uts/v3/canvases/Roots/tahoma_watchnow", "/uts/v3/canvases/roots/tahoma_watchnow"]) {
		test(`${variant}: Watch Now uses the Sports shell at its native anchor through ${path}`, async t => {
			t.mock.method(Storage, "getItem", () => ({}));
			for (const pfm of ["iphone", "ipad", "atv", "desktop"]) {
				const body = {
					data: {
						canvas: {
							shelves: [
								{ id: "before", items: [] },
								{ id: anchorId, items: [{ id: "keep" }], nextToken: "shelf-token" },
							],
							nextToken: "canvas-token",
						},
					},
				};
				const request = { url: `https://uts-api.itunes.apple.com${path}?sf=143470&pfm=${pfm}&v=101`, headers: {}, $argument: "LogLevel=OFF" };
				const response = await processResponse(request, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
				const actual = JSON.parse(response.body);
				assert.deepEqual(
					actual.data.canvas.shelves.map(({ id }) => id),
					["before", shell.id, anchorId],
				);
				assert.deepEqual(actual.data.canvas.shelves[0], body.data.canvas.shelves[0]);
				assert.deepEqual(actual.data.canvas.shelves[2], body.data.canvas.shelves[1]);
				assert.equal(actual.data.canvas.nextToken, "canvas-token");
				assert.deepEqual(
					actual.data.canvas.shelves[1].items.map(({ id }) => id),
					ids.slice(0, 2),
				);
				assert.equal(actual.data.canvas.shelves[1].displayType, "sportsCardLockup");
				assert.deepEqual(actual.data.canvas.shelves[1].header, sportsHeader);
				assert.equal(actual.data.canvas.shelves[1].items[0].flavorType, "Flavor_D");
				assert.equal(actual.data.channels[ids[2]], undefined);
				assert.deepEqual(actual.data.channels[ids[0]].appBundleIds, [["iphone", "ipad"].includes(pfm) ? "com.apple.tv" : "com.apple.TVWatchList"]);
				const twice = await processResponse(request, { headers: { "Content-Type": "application/json" }, body: response.body });
				assert.deepEqual(JSON.parse(twice.body), actual);
			}
		});
	}
}
