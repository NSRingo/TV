import assert from "node:assert/strict";
import test from "node:test";
import { Console, Storage } from "@nsnanocat/util";
import { Request, RequestDev } from "./host.mjs";

Console.logLevel = "OFF";

for (const [variant, processRequest] of [
	["release", Request],
	["dev", RequestDev],
]) {
	test(`${variant}: MLS AUTO preserves the incoming storefront, language and headers`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const pfm of ["ipad", "desktop"])
			for (const sf of ["143441", "143470", "143462", undefined]) {
				const url = new URL("https://uts-api.itunes.apple.com/uts/v3/sporting-events/umc.cse.1zd46m5ezykhybum56m74ccbp?caller=js&ctx_brand=tvs.sbd.7000&locale=zh-Hant&v=101");
				url.searchParams.set("pfm", pfm);
				if (sf !== undefined) url.searchParams.set("sf", sf);
				const headers = { "X-Apple-Store-Front": `${sf ?? "143470"}-18,33`, "x-apple-store-front": `${sf ?? "143470"}-18,33`, "Accept-Language": "zh-Hant", "X-Apple-I-Locale": "zh-Hant_TW" };
				const { $request } = await processRequest({ method: "GET", url: url.toString(), headers: { ...headers }, $argument: "Locale.Default=en-US&Locale.MLS=AUTO&LogLevel=OFF" });
				const actual = new URL($request.url);
				assert.equal(actual.searchParams.get("sf"), sf ?? null);
				assert.equal(actual.searchParams.get("locale"), "zh-Hant");
				assert.equal(actual.searchParams.get("pfm"), "ipad");
				assert.deepEqual($request.headers, headers);
			}
	});

	test(`${variant}: Formula 1 uses its own preset without changing the existing platform branch`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		const { $request } = await processRequest({
			url: "https://uts-api.itunes.apple.com/uts/v3/sporting-events/umc.cse.synthetic?ctx_brand=tvs.sbd.241000&pfm=desktop&sf=143470&locale=zh-Hant",
			headers: { "X-Apple-Store-Front": "143470-18,33", "x-apple-store-front": "143470-18,33", "X-Apple-I-Locale": "zh-Hant_TW" },
			$argument: "Locale.F1=zh-Hans-US&LogLevel=OFF",
		});
		const actual = new URL($request.url);
		assert.equal(actual.searchParams.get("sf"), "143441");
		assert.equal(actual.searchParams.get("pfm"), "desktop");
		assert.equal(actual.searchParams.get("locale"), "zh-Hans");
		assert.equal($request.headers["X-Apple-Store-Front"], "143441-18,33");
		assert.equal($request.headers["x-apple-store-front"], "143441-18,33");
		assert.equal($request.headers["X-Apple-I-Locale"], "zh-Hans_US");
	});

	test(`${variant}: unknown or absent sporting-event brands use Default`, async t => {
		t.mock.method(Storage, "getItem", () => ({}));
		for (const brand of [undefined, "tvs.sbd.synthetic"]) {
			const url = new URL("https://uts-api.itunes.apple.com/uts/v3/sporting-events/umc.cse.synthetic?caller=js&locale=zh-Hant&pfm=desktop&sf=143470&v=101");
			if (brand !== undefined) url.searchParams.set("ctx_brand", brand);
			const { $request } = await processRequest({ method: "GET", url: url.toString(), headers: { "X-Apple-Store-Front": "143470-18,33", "x-apple-i-locale": "zh-Hant_TW" }, $argument: "Locale.Default=zh-Hans-US&LogLevel=OFF" });
			assert.equal(new URL($request.url).searchParams.get("sf"), "143441");
			assert.equal(new URL($request.url).searchParams.get("locale"), "zh-Hans");
			assert.equal(new URL($request.url).searchParams.get("pfm"), "ipad");
			assert.equal($request.headers["X-Apple-Store-Front"], "143441-18,33");
			assert.equal($request.headers["x-apple-i-locale"], "zh-Hans_US");
		}
	});
}
