import { Lodash as _, Console } from "@nsnanocat/util";
import database from "../function/database.mjs";
import setENV from "../function/setENV.mjs";
/***************** Processing *****************/
export async function Request($request) {
	let $response;
	// 解构URL
	const url = new URL($request.url);
	Console.info(`url: ${url.toJSON()}`);
	// 获取连接参数
	const PATHs = url.pathname.split("/").filter(Boolean);
	Console.info(`PATHs: ${PATHs}`);
	// 解析格式
	const FORMAT = ($request.headers?.["Content-Type"] ?? $request.headers?.["content-type"])?.split(";")?.[0];
	Console.info(`FORMAT: ${FORMAT}`);
	/**
	 * @type {{Settings: import('../types').Settings}}
	 */
	const { Settings, Caches, Configs } = setENV("iRingo", "TV", database);
	Console.logLevel = Settings.LogLevel;
	// 解析参数
	const StoreFront = url.searchParams.get("sf");
	const StoreFrontH = url.searchParams.get("sfh");
	const Region = url.searchParams.get("region");
	const Country = url.searchParams.get("country");
	const Locale = url.searchParams.get("locale");
	Console.info(`StoreFront: ${StoreFront}`, `Locale: ${Locale}`);
	// 创建空数据
	let body = {};
	// 方法判断
	switch ($request.method) {
		case "POST":
		case "PUT":
		case "PATCH":
		// biome-ignore lint/suspicious/noFallthroughSwitchClause: <explanation>
		case "DELETE":
			// 格式判断
			switch (FORMAT) {
				case undefined: // 视为无body
					break;
				case "application/x-www-form-urlencoded":
				case "text/plain":
				default:
					// 主机判断
					switch (url.hostname) {
						case "uts-api.itunes.apple.com":
							// 路径判断
							switch (url.pathname) {
								case "/uts/v3/favorite-people":
								case "/uts/v3/favorite-teams":
								case "/uts/v2/favorites":
								case "/uts/v2/favorites/add":
								case "/uts/v2/favorites/remove":
									if ($request.body && Configs.Storefront[Configs.Locale[Settings.Locale.Default]?.countryCode]) $request.body = $request.body.replace(/sf=[\d]{6}/, `sf=${Configs.Storefront[Configs.Locale[Settings.Locale.Default].countryCode]}`);
									break;
							}
							break;
						case "play.itunes.apple.com":
							// 路径判断
							switch (url.pathname) {
								case "/WebObjects/MZPlay.woa/wa/fpsRequest": // 仅存在于 play-edge.itunes.apple.com
									url.hostname = "play-edge.itunes.apple.com";
									url.pathname = "/WebObjects/MZPlayLocal.woa/wa/fpsRequest";
									break;
							}
							break;
						case "play-edge.itunes.apple.com":
							break;
					}
					break;
				case "application/x-mpegURL":
				case "application/x-mpegurl":
				case "application/vnd.apple.mpegurl":
				case "audio/mpegurl":
					//body = M3U8.parse($request.body);
					//Console.debug(`body: ${JSON.stringify(body)}`);
					//$request.body = M3U8.stringify(body);
					break;
				case "text/xml":
				case "text/html":
				case "text/plist":
				case "application/xml":
				case "application/plist":
				case "application/x-plist":
					//body = XML.parse($request.body);
					//Console.debug(`body: ${JSON.stringify(body)}`);
					//$request.body = XML.stringify(body);
					break;
				case "text/vtt":
				case "application/vtt":
					//body = VTT.parse($request.body);
					//Console.debug(`body: ${JSON.stringify(body)}`);
					//$request.body = VTT.stringify(body);
					break;
				case "text/json":
				case "application/json":
					body = JSON.parse($request.body ?? "{}");
					// 主机判断
					switch (url.hostname) {
						case "uts-api.itunes.apple.com":
							// 路径判断
							switch (url.pathname) {
								case "/uts/v3/user/settings":
									SetLocale(Settings.Locale.Default);
									Console.debug(JSON.stringify(body));
									break;
							}
							break;
						case "umc-tempo-api.apple.com":
							// 路径判断
							switch (url.pathname) {
								case "/v3/channels/scoreboard":
								case "/v3/channels/scoreboard/":
									SetLocale(Settings.Locale.Default);
									Console.debug(JSON.stringify(body));
									break;
							}
							break;
					}
					$request.body = JSON.stringify(body);
					break;
				case "application/protobuf":
				case "application/x-protobuf":
				case "application/vnd.google.protobuf":
				case "application/grpc":
				case "application/grpc+proto":
				case "applecation/octet-stream":
					break;
			}
		//break; // 不中断，继续处理URL
		case "GET":
		case "HEAD":
		case "OPTIONS":
		case undefined: // QX牛逼，script-echo-response不返回method
		default:
			// 主机判断
			switch (url.hostname) {
				case "uts-api.itunes.apple.com": {
					delete $request?.headers?.["If-None-Match"];
					delete $request?.headers?.["if-none-match"];
					const Caller = url.searchParams.get("caller"),
						Platform = url.searchParams.get("pfm"),
						Version = Number.parseInt(url.searchParams.get("v"), 10);
					Console.info(`Caller: ${Caller}`, `Platform: ${Platform}`, `Version: ${Version}`);
					// 路径判断
					switch (url.pathname) {
						case "/uts/v3/configurations": {
							SetLocale(Settings.Locale.Default);
							Console.info(`Region: ${Region}`, `Country: ${Country}`, `StoreFrontH: ${StoreFrontH}`);
							break;
						}
						case "/uts/v3/user/settings":
							SetLocale(Settings.Locale.Default);
							break;
						case "/uts/v3/canvases/Roots/watchNow":
						case "/uts/v3/canvases/roots/tahoma_watchnow":
						case "/uts/v3/shelves/uts.col.UpNext":
							SetLocale(Settings.Locale.Default);
							if (Settings.ThirdParty) if (Platform === "desktop") url.searchParams.set("pfm", "appletv");
							break;
						case "/uts/v3/canvases/Channels/tvs.sbd.4000":
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.4000":
						case "/uts/v2/brands/appleTvPlus":
							SetLocale(Settings.Locale.AppleTV);
							break;
						case "/uts/v3/canvases/Channels/tvs.sbd.7000":
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.7000":
						case "/uts/v3/shelves/edt.col.63bf2052-50b9-44c8-a67e-30e196e19c60":
							SetLocale(Settings.Locale.MLS);
							break;
						case "/uts/v3/canvases/Channels/tvs.sbd.241000":
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.241000":
							SetLocale(Settings.Locale.F1);
							break;
						case "/uts/v3/canvases/Channels/tvs.sbd.9000":
						case "/uts/v3/channels/tvs.sbd.9000":
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.9000":
							SetLocale(Settings.Locale.Netflix);
							break;
						case "/uts/v3/channels":
						case "/uts/v2/brands":
							SetLocale(Settings.Locale.Default);
							break;
						case "/uts/v3/canvases/Roots/sports":
						case "/uts/v3/canvases/Roots/tahoma_sports":
						case "/uts/v3/shelves/uts.col.PersonalizedLiveSports":
						case "/uts/v3/clock-scores":
						case "/uts/v3/leagues":
						case "/uts/v2/sports/clockscore":
						case "/uts/v2/sports/competitors":
						case "/uts/v2/sports/league":
						case "/uts/v2/sports/leagues":
						case "/uts/v2/sports/statsIdLookup":
						case "/uts/v2/sports/teamsNearMe":
						case "/uts/v3/canvases/Rooms/edt.item.633e0768-2135-43ac-a878-28965b853ec5": // FIFA World Cup 2022
						case "/uts/v3/canvases/Rooms/edt.item.635968ac-89d7-4619-8f5d-8c7890aef813": // NFL THANKSGIVING 2022
							SetLocale(Settings.Locale.Default);
							if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
							break;
						case "/uts/v3/canvases/Rooms/edt.item.62327df1-6874-470e-98b2-a5bbeac509a2": // Friday Night Baseball - MLB - Apple TV+
							SetLocale(Settings.Locale.MLB);
							if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
							break;
						case "/uts/v3/canvases/Roots/kids":
						case "/uts/v3/canvases/Roots/tahoma_kids":
							SetLocale(Settings.Locale.Default);
							//if (Platform === "desktop") url.searchParams.set("caller", "js");
							break;
						case "/uts/v3/canvases/Roots/kids/tahoma_kids":
							SetLocale(Settings.Locale.Default);
							url.pathname = "/uts/v3/canvases/Roots/tahoma_kids";
							break;
						case "/uts/v3/canvases/Roots/store":
						case "/uts/v3/canvases/Roots/tahoma_store":
							SetLocale(Settings.Locale.Default);
							break;
						case "/uts/v3/canvases/Roots/movies":
							SetLocale(Settings.Locale.Default);
							if (Settings.ThirdParty) if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
							break;
						case "/uts/v3/canvases/Roots/tv":
							SetLocale(Settings.Locale.Default);
							if (Settings.ThirdParty) if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
							break;
						case "/uts/v3/favorite-people":
						case "/uts/v3/favorite-teams":
						case "/uts/v2/favorites":
						case "/uts/v2/favorites/add":
						case "/uts/v2/favorites/remove":
							SetLocale(Settings.Locale.Default);
							break;
						case "/uts/v3/canvases/Roots/tahoma_searchlanding":
						case "/uts/v3/search":
						case "/uts/v3/search/landing":
						case "/uts/v2/search/incremental":
						case "/uts/v2/search/landing":
							SetLocale(Settings.Locale.Default);
							break;
						case "/uts/v3/watchlist":
						case "/uts/v2/watchlist/contains":
						case "/uts/v2/watchlist/search":
							SetLocale(Settings.Locale.Default);
							if (Settings.ThirdParty) if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
							break;
						default: {
							//if (Settings["ThirdParty"]) url.searchParams.set("pfm", (Platform === "desktop") ? "ipad" : Platform);
							const ContextBrand = url.searchParams.get("ctx_brand");
							let PathBrand;
							switch (PATHs[2]) {
								case "canvases":
									switch (PATHs[3]) {
										case "Channels":
											PathBrand = PATHs[4];
											break;
										case "Sports":
											//if (Settings["ThirdParty"])
											if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
											break;
									}
									break;
								case "channels":
									PathBrand = PATHs[3];
									break;
								case "shelves":
									switch (PATHs[3]?.startsWith("uts.col.ChannelUpNext.")) {
										case true:
											PathBrand = PATHs[3].slice("uts.col.ChannelUpNext.".length);
											break;
									}
									break;
								case "brands":
									PathBrand = PATHs[3];
									break;
								case "sporting-events":
									//if (Settings["ThirdParty"])
									switch (ContextBrand?.split(",").find(id => Object.values(Configs.Brand).includes(id))) {
										case Configs.Brand.F1:
											break;
										default:
											if (Platform === "desktop") url.searchParams.set("pfm", "ipad");
											break;
									}
									break;
							}
							switch (PathBrand ?? ContextBrand?.split(",").find(id => Object.values(Configs.Brand).includes(id))) {
								case Configs.Brand.AppleTV:
									SetLocale(Settings.Locale.AppleTV);
									break;
								case Configs.Brand.F1:
									SetLocale(Settings.Locale.F1);
									break;
								case Configs.Brand.MLS: // MLS
									SetLocale(Settings.Locale.MLS);
									break;
								case Configs.Brand.MLB:
									SetLocale(Settings.Locale.MLB);
									break;
								case Configs.Brand.Netflix:
									SetLocale(Settings.Locale.Netflix);
									break;
								default:
									SetLocale(Settings.Locale.Default);
									break;
							}
							break;
						}
					}
					break;
				}
				case "umc-tempo-api.apple.com":
					switch (url.pathname) {
						case "/v3/register":
						case "/v3/channels/scoreboard":
						case "/v3/channels/scoreboard/":
							SetLocale(Settings.Locale.Default);
							break;
						default:
							if (url.pathname.includes("/v3/register/")) SetLocale(Settings.Locale.Default);
							break;
					}
					break;
				/*
				case "play.itunes.apple.com":
					// 路径判断
					switch (url.pathname) {
						case "/WebObjects/MZPlay.woa/hls/subscription/playlist.m3u8":
							url.hostname = "play-edge.itunes.apple.com";
							url.pathname = "/WebObjects/MZPlayLocal.woa/hls/subscription/playlist.m3u8"; // 仅存在于 play-edge.itunes.apple.com
							break;
					}
					break;
				case "play-edge.itunes.apple.com":
					// 路径判断
					switch (url.pathname) {
						case "/WebObjects/MZPlayLocal.woa/hls/playlist.m3u8":
							url.hostname = "play.itunes.apple.com";
							url.pathname = "/WebObjects/MZPlay.woa/hls/playlist.m3u8"; // 仅存在于 play.itunes.apple.com
							break;
					}
					break;
				*/
				case "play-cdn.itunes.apple.com":
					url.hostname = "play.itunes.apple.com";
					break;
				case "play-edge-cdn.itunes.apple.com":
					url.hostname = "play-edge.itunes.apple.com";
					break;
			}
			break;
		case "CONNECT":
		case "TRACE":
			break;
	}
	Console.info(`StoreFront: ${url.searchParams.get("sf")}`, `Locale = ${url.searchParams.get("locale")}`);
	$request.url = url.toString();
	Console.debug(`$request.url: ${$request.url}`);
	return { $request, $response };

	/**
	 * 按用户预设直接改写当前请求的语言与地区。
	 * Apply the user preset directly to the current request locale and region.
	 * @param {string} Preset - 当前分支的用户 Locale 预设 / User Locale preset for the current branch.
	 * @returns {void} 不返回数据，直接修改 URL 与请求头 / No data; modifies the URL and headers in place.
	 */
	function SetLocale(Preset) {
		let SelectedLocale = Preset;
		switch (SelectedLocale) {
			case "INHERIT":
				SelectedLocale = Settings.Locale.Default;
				break;
		}
		switch (SelectedLocale) {
			case "AUTO":
				break;
			default: {
				const LocaleConfig = Configs.Locale[SelectedLocale];
				switch (LocaleConfig) {
					case undefined:
						Console.warn(`Unknown Locale: ${SelectedLocale}`);
						break;
					default: {
						const CountryCode = LocaleConfig.countryCode;
						url.searchParams.set("locale", LocaleConfig.locale);
						if (Configs.Storefront[CountryCode]) {
							if (Region) url.searchParams.set("region", CountryCode);
							if (Country) url.searchParams.set("country", CountryCode);
							if (StoreFrontH) url.searchParams.set("sfh", StoreFrontH.replace(/\d{6}/, Configs.Storefront[CountryCode]));
						}
						for (const key of Object.keys($request.headers ?? {})) if (key.toLowerCase() === "x-apple-store-front" && Configs.Storefront[CountryCode]) $request.headers[key] = $request.headers[key].replace(/\d{6}/, Configs.Storefront[CountryCode]);
						if (StoreFront || Configs.Storefront[CountryCode]) url.searchParams.set("sf", Configs.Storefront[CountryCode] ?? StoreFront);
						break;
					}
				}
				break;
			}
		}
		Console.info(`Preset = ${Preset}, CC = ${Configs.Locale[SelectedLocale]?.countryCode}`);
	}
}
