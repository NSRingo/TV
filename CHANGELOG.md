### 🆕 New Features
  * 新增可配置的品牌入口，默认补入 F1、MLS、MLB 和 Lumen，覆盖适用的侧边栏、首页频道行与搜索落地页。
    * dev 版可另行启用 Netflix，支持独立地区设置及对应的导航、卡片和图片素材；main 不提供 Netflix 参数。
  * Watch Now 新增官方体育导航行，按品牌选择补入 F1、MLS 和 Friday Night Baseball，保留原站已有卡片、顺序和分页。
  * Lumen 支持按频道名前缀匹配搜索入口，并可通过 `LumenKey` 合并影视搜索结果，提供频道、Room 和独立内容行的原生结构适配。
  * 新增 `Locale` 语言设置，默认 `AUTO` 跟随 App 请求语言；手动选择时仅覆盖 UTS 接口的 `locale` 参数。
  * 新增 tvkit 云端代理支持，可用于 Pages、Workers 和 Vercel，转发 UTS / UMC 请求并按请求隔离运行参数。
  * 新增 Egern 支持，并提供 Surge、Loon、Shadowrocket、Stash、Egern 的云端 Rewrite 模块。

### ♻️ Changes
  * 使用 `Brands` 取代旧 `Tabs` 设置；不再按列表筛选或重建普通导航，原站 Apple TV、主页、资料库等入口保持原有内容与顺序。
  * 完善分类地区设置及 storefront 请求处理；F1 使用体育地区，MLS 沿用原创内容地区，dev 版 Netflix 可独立选择地区或 `AUTO`。
  * 增加 F1、频道分组和体育导航行的多语言名称，并为日区 Friday Night Baseball 提供对应名称；已有服务器本地化内容保持原样。
  * Lumen 按 UTS 协议版本补齐行头部与完整 Brand，支持关注列表和观看活动，保留固定、隐藏等用户偏好，并编排电影已有的观看方式、简介和信息章节。
  * dev 版 Netflix 使用真实 App 身份、平台对应的图标与品牌封面，并补齐单集图片尺寸。
  * Lumen 省略空类型列表以保留 tvOS 影视卡片；侧栏改用透明矢量符号与客户端圆形底板，避免图标缩小并减少内部留白。

### 🐛 Bug Fixes
  * UTS 请求不再携带条件 `If-None-Match`，避免缓存验证影响响应处理。
  * 修正从 `sfh` 解析 storefront 及响应地区的兼容性，并保留 MLS 赛事原有地区。
