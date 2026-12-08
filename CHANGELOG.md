### 🆕 New Features
  * 新增可配置的品牌入口，默认补入 F1、MLS 和 Lumen，覆盖适用的侧边栏、首页频道行与搜索落地页；全部取消选择即可关闭额外品牌注入。
  * Watch Now 新增官方体育导航行，按品牌选择补入 F1 和 MLS，保留原站已有卡片、顺序和分页。
  * Lumen 支持按频道名前缀匹配搜索入口，并可通过 `LumenKey` 合并影视搜索结果；留空密钥仍可使用频道入口。提供频道、Room 和独立内容行的原生结构适配。
  * 新增按 Brand 划分的 `Locale.*` 语言与地区预设，单项设置同时映射语言和 storefront，避免无效组合。
    * `Default` 默认 `AUTO`，保留原请求；品牌可选择 `INHERIT` 跟随默认设置，或选择 `AUTO` 保留该品牌原请求。
    * Apple TV 默认使用 `zh-Hans-SG`，MLS 默认使用 `INHERIT`，F1 默认使用 `en-US`。
    * 按请求路径及 `ctx_brand` 识别品牌，同步处理语言、`sf`/`sfh`、已有 `region`/`country` 参数、`X-Apple-I-Locale` 和 storefront 请求头。
  * 新增官网偏好面板，可配置品牌、语言与地区等选项，并按通用、地区、Lumen、调试分组展示。
  * 新增 `Storage` 设置来源模式，支持 `PersistentStore`（默认）、`Argument` 和 `database`，并在界面中说明各模式的取值优先级。
  * 新增 TVKit 云端代理支持，可用于 Pages、Workers 和 Vercel，转发 UTS / UMC 请求并按请求隔离运行参数。
  * 新增 Egern 支持，并提供 Surge、Loon、Shadowrocket、Stash、Egern 的云端 Rewrite 模块，可选择 Pages 或 Workers 服务端点。

### 🛠️ Bug Fixes
  * UTS 请求不再携带条件 `If-None-Match`，避免缓存验证影响响应处理。

### 🔣 Dependencies
  * 更新 `@nsnanocat/url` 至 `1.2.6`、`@nsnanocat/util` 至 `2.7.6`，新增 Hono `4.13.5`。
  * 参数构造器由 `@iringo/arguments-builder` `1.8.5` 迁移至 `@nsnanocat/arguments-builder` `1.8.7`。
  * 构建工具由 Rspack `1.1.8` 与 `node-polyfill-webpack-plugin` `4.1.0` 迁移至 Rollup `4.63.1`，新增 `@rollup/plugin-node-resolve` `16.0.3` 和 `@rollup/plugin-terser` `1.0.0`。
  * 新增 Biome `2.5.11`、`npm-run-all` `4.1.5`、TypeScript `6.0.3` 和 Wrangler `4.127.1` 开发依赖。
  * 将 Egern 转换使用的 Puppeteer 固定为 `25.7.0`。

### ‼️ Breaking Changes
  * 旧 `Tabs`、标量 `Locale` 和全部 `CountryCode.*` 分类设置已停用，不执行迁移或兼容读取；请改用 `Brands` 与各 Brand 的 `Locale.*` 预设。
  * Lumen 使用 `Locale.Default`，不设独立品牌预设。

### 🔄 Other Changes
  * 不再按列表筛选或重建普通导航，原站 Apple TV、主页、资料库等入口保持原有内容与顺序。
  * 增加 F1、频道分组和体育导航行的多语言名称；已有服务器本地化内容保持原样。
  * Lumen 按 UTS 协议版本补齐行头部与完整 Brand，支持关注列表和观看活动，保留固定、隐藏等用户偏好，并编排电影已有的观看方式、简介和信息章节。
  * Lumen 省略空类型列表以保留 tvOS 影视卡片；侧栏改用透明矢量符号与客户端圆形底板，避免图标缩小并减少内部留白。
