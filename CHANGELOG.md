### 🆕 New Features
  * 新增可配置的品牌入口，默认补入 Apple TV、F1、MLS 和 Lumen；全部取消选择即可关闭额外品牌注入。
  * Watch Now 新增 F1 和 MLS 体育导航入口。
  * Lumen 支持频道入口及影视搜索，可通过 `LumenKey` 启用搜索鉴权；留空密钥仍可使用频道入口。
  * 新增按 Brand 划分的 `Locale.*` 语言与地区预设，单项设置同时选择语言和地区。
  * 新增官网偏好面板，并按通用、地区、Lumen、调试分组展示设置。
  * 新增 `Storage` 设置来源模式，支持 `PersistentStore`、`Argument` 和 `database`。
  * 新增 TVKit 云端代理支持，可用于 Pages、Workers 和 Vercel。
  * 新增 Egern 支持，并提供 Surge、Loon、Shadowrocket、Stash、Egern 的云端 Rewrite 模块。

### 🛠️ Bug Fixes
  * UTS 请求不再携带条件 `If-None-Match`，避免缓存验证影响响应处理。
  * 修复搜索已有品牌入口被重新置顶的问题，保留原有位置。

### 🔣 Dependencies
  * 更新 `@nsnanocat/url` 至 `1.2.6`、`@nsnanocat/util` 至 `2.7.8`，新增 Hono `5.0.1`。
  * 参数构造器由 `@iringo/arguments-builder` `1.8.5` 迁移至 `@nsnanocat/arguments-builder` `1.8.7`。
  * 构建工具由 Rspack `1.1.8` 与 `node-polyfill-webpack-plugin` `4.1.0` 迁移至 Rollup `4.70.2`，新增 `@rollup/plugin-node-resolve` `16.1.0` 和 `@rollup/plugin-terser` `1.1.0`。
  * 新增 Biome `2.6.10`、`npm-run-all` `4.1.5`、TypeScript `7.0.2` 和 Wrangler `4.173.1` 开发依赖。
  * 将 Egern 转换使用的 Puppeteer 固定为 `25.7.0`。

### ‼️ Breaking Changes
  * 模块、包名与偏好面板标识统一为 TVKit，设置存储键改用 `@iRingo.TVKit.*`。
  * 旧 `Tabs`、标量 `Locale` 和全部 `CountryCode.*` 分类设置已停用，不执行迁移或兼容读取；请改用 `Brands` 与各 Brand 的 `Locale.*` 预设。
  * Lumen 使用 `Locale.Default`，不设独立品牌预设。

### 🔄 Other Changes
  * 普通导航保留原站内容与顺序。
  * 增加 F1、频道分组和体育导航行的多语言名称。
  * 完善 Lumen 的原生页面结构、观看状态与电影信息展示。
  * 优化 Lumen 的 tvOS 卡片与侧栏图标显示。
