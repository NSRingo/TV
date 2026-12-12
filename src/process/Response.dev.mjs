import { URL } from "@nsnanocat/url";
import { Lodash as _, Console } from "@nsnanocat/util";
import InjectBrand from "../class/InjectBrand.mjs";
import database from "../function/database.mjs";
import setENV from "../function/setENV.mjs";
/***************** Processing *****************/
export async function Response($request, $response) {
	// 解构URL
	const url = new URL($request.url);
	Console.info(`url: ${url.toJSON()}`);
	// 获取连接参数
	const PATHs = url.pathname.split("/").filter(Boolean);
	Console.info(`PATHs: ${PATHs}`);
	// 解析格式
	const FORMAT = ($response.headers?.["Content-Type"] ?? $response.headers?.["content-type"])?.split(";")?.[0];
	Console.info(`FORMAT: ${FORMAT}`);
	/**
	 * @type {{Settings: import('../types').Settings}}
	 */
	const { Settings } = setENV("iRingo", "TV", database);
	Console.logLevel = Settings.LogLevel;
	// 创建空数据
	let body = {};
	// 格式判断
	switch (FORMAT) {
		case undefined: // 视为无body
			break;
		case "application/x-www-form-urlencoded":
		case "text/plain":
		default:
			break;
		case "application/x-mpegURL":
		case "application/x-mpegurl":
		case "application/vnd.apple.mpegurl":
		case "audio/mpegurl":
			//body = M3U8.parse($response.body);
			//Console.debug(`body: ${JSON.stringify(body)}`);
			//$response.body = M3U8.stringify(body);
			break;
		case "text/xml":
		case "text/html":
		case "text/plist":
		case "application/xml":
		case "application/plist":
		case "application/x-plist":
			//body = XML.parse($response.body);
			//Console.debug(`body: ${JSON.stringify(body)}`);
			//$response.body = XML.stringify(body);
			break;
		case "text/vtt":
		case "application/vtt":
			//body = VTT.parse($response.body);
			//Console.debug(`body: ${JSON.stringify(body)}`);
			//$response.body = VTT.stringify(body);
			break;
		case "text/json":
		case "application/json":
			body = JSON.parse($response.body);
			// 主机判断
			switch (url.hostname) {
				case "uts-api.itunes.apple.com": {
					const Platform = url.searchParams.get("pfm");
					Console.info(`Platform = ${Platform}`);
					const StoreFront = url.searchParams.get("sf") ?? url.searchParams.get("sfh")?.split("-")[0];
					Console.info(`StoreFront = ${StoreFront}`);
					const headers = Object.fromEntries(Object.entries($request.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
					const Locale = url.searchParams.get("locale") || headers["x-apple-i-locale"] || headers["accept-language"]?.split(",")[0].split(";")[0] || "en";
					/** @type {import('../class/InjectBrand.mjs').BrandContext} */
					const brandContext = { pfm: Platform, locale: Locale, settings: Settings };
					const injectBrand = new InjectBrand(brandContext);
					// 路径判断
					switch (url.pathname) {
						case "/uts/v3/configurations":
							if (body.data?.applicationProps?.tabs) injectBrand.InjectUTSConfigurationTabs(body.data.applicationProps.tabs, brandContext);
							body = injectBrand.InjectUTSConfigurationChannelsAndApps(body, brandContext);
							break;
						case "/uts/v3/search/landing":
						case "/uts/v3/canvases/Roots/tahoma_searchlanding":
							body = injectBrand.InjectSearchLanding(body, brandContext);
							break;
						case "/uts/v3/search":
							if (url.searchParams.get("searchTerm")?.trim()) {
								body = await injectBrand.InjectSearch(body, { ...brandContext, searchTerm: url.searchParams.get("searchTerm") ?? "", topResultsOnly: url.searchParams.get("topResultsOnly") === "true", lumenKey: Settings.LumenKey });
							}
							break;
						case "/uts/v3/shelves/uts.col.search.TR":
							if (url.searchParams.get("searchTerm")?.trim()) {
								body = await injectBrand.InjectTopResults(body, { ...brandContext, searchTerm: url.searchParams.get("searchTerm") ?? "", lumenKey: Settings.LumenKey });
							}
							break;
						case "/uts/v3/shelves/uts.col.search.BR":
							if (url.searchParams.get("searchTerm")?.trim()) {
								body = injectBrand.InjectBrandResults(body, { ...brandContext, searchTerm: url.searchParams.get("searchTerm") ?? "" });
							}
							break;
						case "/uts/v3/channels":
							_.set(body, "data.channels", body.data?.channels ?? {});
							injectBrand.InjectChannels(body.data.channels, brandContext);
							break;
						case "/uts/v3/user/settings":
							_.set(body, "data.brandSidebarSetting", body.data?.brandSidebarSetting ?? {});
							injectBrand.InjectUTSUserSettings(body.data.brandSidebarSetting);
							break;
						case "/uts/v3/canvases/Roots/watchNow": // 立即观看
						case "/uts/v3/canvases/Roots/tahoma_watchnow":
						// biome-ignore lint/suspicious/noFallthroughSwitchClause: 首页继续执行原播放地址处理
						case "/uts/v3/canvases/roots/tahoma_watchnow":
							body = injectBrand.InjectWatchNowLockup(body, brandContext);
							if (body.data?.canvas?.shelves) {
								const channels = body.data.channels ?? {};
								injectBrand.InjectSports(body.data.canvas.shelves, channels, brandContext);
								if (!body.data.channels && Object.keys(channels).length) body.data.channels = channels;
							}
						case "/uts/v3/canvases/Channels/tvs.sbd.4000": // Apple TV+
						case "/uts/v3/canvases/Channels/tvs.sbd.241000": // Formula 1
						case "/uts/v3/canvases/Channels/tvs.sbd.7000": {
							// MLS Season Pass
							if (Settings?.isWorkaroundSSLPinning) {
								let shelves = body?.data?.canvas?.shelves;
								if (shelves) {
									shelves = shelves.map(shelf => {
										if (shelf?.items) {
											shelf.items = shelf.items.map(item => {
												let playable = item?.playable || item?.videos?.shelfVideoTall;
												const playables = item?.playables;
												if (playable) playable = setPlayable(playable, Settings?.HLSUrl, Settings?.FPSUrl);
												if (playables) Object.keys(playables).forEach(playable => (playables[playable] = setPlayable(playables[playable], Settings?.HLSUrl, Settings?.FPSUrl)));
												return item;
											});
										}
										return shelf;
									});
									body.data.canvas.shelves = shelves;
								}
							}
							break;
						}
						case "/uts/v3/shelves/uts.col.UpNext": // 待播清單
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.4000": // Apple TV+ 待播節目
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.241000": // Formula 1 待播節目
						case "/uts/v3/shelves/uts.col.ChannelUpNext.tvs.sbd.7000": // MLS Season Pass 待播節目
						case "/uts/v3/shelves/edt.col.62d7229e-d9a1-4f00-98e5-458c11ed3938": {
							// 精選推薦
							if (Settings?.isWorkaroundSSLPinning) {
								const shelf = body?.data?.shelf;
								if (shelf?.items) {
									shelf.items = shelf.items.map(item => {
										let playable = item?.playable || item?.videos?.shelfVideoTall;
										const playables = item?.playables;
										if (playable) playable = setPlayable(playable, Settings?.HLSUrl, Settings?.FPSUrl);
										if (playables) Object.keys(playables).forEach(playable => (playables[playable] = setPlayable(playables[playable], Settings?.HLSUrl, Settings?.FPSUrl)));
										return item;
									});
								}
							}
							break;
						}
						default:
							switch (PATHs[0]) {
								case "uts":
									switch (PATHs[1]) {
										case "v3":
											switch (PATHs[2]) {
												case "movies": // uts/v3/movies/
												case "shows": // uts/v3/shows/
												case "episodes": // uts/v3/episodes/
												case "sporting-events": {
													// uts/v3/sporting-events/
													switch (Platform) {
														case "iphone":
														case "iPhone":
														case "ipad":
														case "atv":
														case "appletv":
															if (PATHs[2] === "shows" && Settings.Brands.includes("tvs.sbd.9000") && body.data?.channels?.["tvs.sbd.9000"]) {
																for (const episode of body.data.episodes ?? []) {
																	for (const image of [episode.images?.contentImage, episode.images?.posterArt]) {
																		if (image) {
																			image.width = 3840;
																			image.height = 2160;
																		}
																	}
																}
															}
															break;
													}
													if (Settings?.isWorkaroundSSLPinning) {
														let shelves = body?.data?.canvas?.shelves;
														let backgroundVideo = body?.data?.content?.backgroundVideo;
														const playables = body?.data?.playables;
														if (shelves) {
															shelves = shelves.map(shelf => {
																if (shelf?.items) {
																	shelf.items = shelf.items.map(item => {
																		let playable = item?.playable || item?.videos?.shelfVideoTall;
																		if (playable) playable = setPlayable(playable, Settings?.HLSUrl, Settings?.FPSUrl);
																		const playables = item?.playables;
																		if (playables) Object.keys(playables).forEach(playable => (playables[playable] = setPlayable(playables[playable], Settings?.HLSUrl, Settings?.FPSUrl)));
																		return item;
																	});
																}
																return shelf;
															});
															body.data.canvas.shelves = shelves;
														}
														if (backgroundVideo) backgroundVideo = setPlayable(backgroundVideo, Settings?.HLSUrl, Settings?.FPSUrl);
														if (playables) Object.keys(playables).forEach(playable => (playables[playable] = setPlayable(playables[playable], Settings?.HLSUrl, Settings?.FPSUrl)));
													}
													break;
												}
											}
											break;
									}
									break;
							}
							break;
					}
					break;
				}
				case "umc-tempo-api.apple.com":
					// 路径判断
					switch (url.pathname) {
						case "/v3/register":
						case "/v3/channels/scoreboard":
						case "/v3/channels/scoreboard/":
							Console.debug(JSON.stringify(body));
							//body.channels.storeFront = "UNITED_STATES";
							//body.channels.storeFront = "TAIWAN";
							break;
						default:
							break;
					}
					break;
			}
			const searchScope = ["/uts/v3/search", "/uts/v3/search/landing", "/uts/v3/canvases/Roots/tahoma_searchlanding", "/uts/v3/shelves/uts.col.search.TR", "/uts/v3/shelves/uts.col.search.BR"].includes(url.pathname);
			if (url.hostname === "uts-api.itunes.apple.com" && Settings.Brands.includes("tvs.sbd.lumen")) applyLumenBrandContext(body, false, searchScope);
			$response.body = JSON.stringify(body);
			break;
		case "application/protobuf":
		case "application/x-protobuf":
		case "application/vnd.google.protobuf":
		case "application/grpc":
		case "application/grpc+proto":
		case "application/octet-stream":
			break;
	}
	return $response;

	/***************** Function *****************/
	/**
	 * 为 Lumen 入口及搜索页的 Lumen 结果补充品牌上下文，不修复其他后端链接。
	 * Supply brand context to Lumen entries and search-page results without repairing other backend links.
	 * @param {Object} value - 待原地处理的 JSON 值 / JSON value to update in place.
	 * @param {boolean} inheritedScope - 当前值是否已位于目标实体中 / Whether this value is already within a target entity.
	 * @param {boolean} searchScope - 当前响应是否属于搜索页或搜索分类 / Whether the response belongs to search or a search category.
	 * @returns {Object} 原 JSON 值 / Original JSON value.
	 */
	function applyLumenBrandContext(value, inheritedScope = false, searchScope = false) {
		if (value && typeof value === "object") {
			const scope = inheritedScope || value.id === "tvs.sbd.lumen" || (searchScope && typeof value.id === "string" && value.id.startsWith("umc.cmc.lumen"));
			if (scope) {
				if (typeof value.url === "string" && value.url.startsWith("https://tv.apple.com/")) {
					const link = new URL(value.url);
					link.searchParams.set("ctx_brand", "tvs.sbd.lumen");
					value.url = link.toString();
				}
				if (Array.isArray(value.universalLinks)) {
					value.universalLinks = value.universalLinks.map(link => {
						if (typeof link === "string" && link.startsWith("https://tv.apple.com/")) {
							const navigation = new URL(link);
							navigation.searchParams.set("ctx_brand", "tvs.sbd.lumen");
							return navigation.toString();
						}
						return link;
					});
				}
			}
			for (const nested of Object.values(value)) applyLumenBrandContext(nested, scope, searchScope);
		}
		return value;
	}

	function setPlayable(playable, HLSUrl, FPSUrl) {
		Console.log("☑️ Set Playable Content");
		let assets = playable?.assets;
		const itunesMediaApiData = playable?.itunesMediaApiData;
		if (assets) assets = setUrl(assets, HLSUrl, FPSUrl);
		if (itunesMediaApiData?.movieClips) itunesMediaApiData.movieClips = itunesMediaApiData.movieClips.map(movieClip => setUrl(movieClip, HLSUrl, FPSUrl));
		if (itunesMediaApiData?.offers) itunesMediaApiData.offers = itunesMediaApiData.offers.map(offer => setUrl(offer, HLSUrl, FPSUrl));
		if (itunesMediaApiData?.personalizedOffers) itunesMediaApiData.personalizedOffers = itunesMediaApiData.personalizedOffers.map(personalizedOffer => setUrl(personalizedOffer, HLSUrl, FPSUrl));
		Console.log("✅ Set Playable Content");
		return playable;

		function setUrl(asset) {
			Console.log("☑️ Set Url");
			if (asset?.hlsUrl) {
				const hlsUrl = new URL(asset.hlsUrl);
				switch (hlsUrl.hostname) {
					case "play.itunes.apple.com":
						hlsUrl.hostname = "play-cdn.itunes.apple.com";
						break;
					case "play-edge.itunes.apple.com":
						hlsUrl.hostname = "play-edge-cdn.itunes.apple.com";
						break;
				}
				asset.hlsUrl = hlsUrl.toString();
			}
			Console.log("✅ Set Url");
			return asset;
		}
		/*
		function setUrl(asset, HLSUrl, FPSUrl) {
			Console.log("☑️ Set Url");
			if (asset?.hlsUrl) {
				switch (hlsUrl.pathname) {
					case "/WebObjects/MZPlay.woa/hls/playlist.m3u8":
						hlsUrl.hostname = HLSUrl || "play.itunes.apple.com";
						switch (hlsUrl.hostname) {
							case "play.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlay.woa/hls/playlist.m3u8";
								break;
							case "play-edge.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlayLocal.woa/hls/playlist.m3u8";
								break;
						}
						break;
					case "/WebObjects/MZPlayLocal.woa/hls/subscription/playlist.m3u8":
						hlsUrl.hostname = HLSUrl || "play-edge.itunes.apple.com";
						switch (hlsUrl.hostname) {
							case "play.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlay.woa/hls/subscription/playlist.m3u8";
								break;
							case "play-edge.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlayLocal.woa/hls/subscription/playlist.m3u8";
								break;
						}
						break;
					case "/WebObjects/MZPlay.woa/hls/workout/playlist.m3u8":
						hlsUrl.hostname = HLSUrl || "play.itunes.apple.com";
						switch (hlsUrl.hostname) {
							case "play.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlay.woa/hls/workout/playlist.m3u8";
								break;
							case "play-edge.itunes.apple.com":
								hlsUrl.pathname = "/WebObjects/MZPlayLocal.woa/hls/workout/playlist.m3u8";
								break;
						}
						break;
				}
				asset.hlsUrl = hlsUrl.toString();
			}
			if (asset?.fpsKeyServerUrl) {
				const fpsKeyServerUrl = new URL(asset.fpsKeyServerUrl);
				fpsKeyServerUrl.hostname = FPSUrl || "play-edge.itunes.apple.com";
				switch (fpsKeyServerUrl.hostname) {
					case "play.itunes.apple.com":
						fpsKeyServerUrl.pathname = "/WebObjects/MZPlay.woa/wa/fpsRequest";
						break;
					case "play-edge.itunes.apple.com":
						fpsKeyServerUrl.pathname = "/WebObjects/MZPlayLocal.woa/wa/fpsRequest";
						break;
				}
				asset.fpsKeyServerUrl = fpsKeyServerUrl.toString();
			}
			if (asset?.fpsNonceServerUrl) {
				const fpsNonceServerUrl = new URL(asset.fpsNonceServerUrl);
				fpsNonceServerUrl.hostname = FPSUrl || "play.itunes.apple.com";
				switch (fpsNonceServerUrl.hostname) {
					case "play.itunes.apple.com":
						fpsNonceServerUrl.pathname = "/WebObjects/MZPlay.woa/wa/checkInNonceRequest";
						break;
					case "play-edge.itunes.apple.com":
						fpsNonceServerUrl.pathname = "/WebObjects/MZPlayLocal.woa/wa/checkInNonceRequest";
						break;
				}
				asset.fpsNonceServerUrl = fpsNonceServerUrl.toString();
			}
			Console.log("✅ Set Url");
			return asset;
		}
		*/
	}
}
