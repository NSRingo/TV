export interface Settings {
    /**
     * 启用第三方 App 与 TV app 关联功能
     *
     * 是否将桌面版/macOS版/app版等平台的 TV app 转换至 iPad 版，以启用第三方 App 与 TV app 关联功能(如: Disney+, Prime Video 等)。
     *
     * @defaultValue false
     */
    ThirdParty?: boolean;
    /**
     * 启用绕过 SSL 证书固定校验
     *
     * 是否绕过播放列表所使用域名的证书固定校验功能，从而恢复对DualSubs的双语字幕支持。
     *
     * @defaultValue true
     */
    isWorkaroundSSLPinning?: boolean;
    Locale?: {
    /**
         * [地区] 默认 语言与地区
         *
         * 选择非品牌及无法识别品牌请求的语言与地区；AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "AUTO"
         */
        Default?: 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
    /**
         * [地区] Apple TV 语言与地区
         *
         * 选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'INHERIT'` - 跟随默认语言与地区
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "zh-Hans-SG"
         */
        AppleTV?: 'INHERIT' | 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
    /**
         * [地区] F1 语言与地区
         *
         * 选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'INHERIT'` - 跟随默认语言与地区
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "zh-Hans-SG"
         */
        F1?: 'INHERIT' | 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
    /**
         * [地区] MLS 语言与地区
         *
         * 选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'INHERIT'` - 跟随默认语言与地区
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "zh-Hans-SG"
         */
        MLS?: 'INHERIT' | 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
    /**
         * [地区] MLB 语言与地区
         *
         * 选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'INHERIT'` - 跟随默认语言与地区
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "en-US"
         */
        MLB?: 'INHERIT' | 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
    /**
         * [地区] Netflix 语言与地区
         *
         * 选择此品牌的语言与地区；INHERIT 跟随默认设置，AUTO 保留原请求。
         *
         * @remarks
         *
         * Possible values:
         * - `'INHERIT'` - 跟随默认语言与地区
         * - `'AUTO'` - 自动（保留 App 语言与地区）
         * - `'zh-Hans-CN'` - 简体中文（中国大陆）
         * - `'zh-Hans-SG'` - 简体中文（新加坡）
         * - `'zh-Hans-US'` - 简体中文（美国）
         * - `'zh-Hant-TW'` - 繁体中文（中国台湾）
         * - `'zh-Hant-HK'` - 繁体中文（中国香港）
         * - `'yue-Hant-HK'` - 粤语繁体（中国香港）
         * - `'en-US'` - 英语（美国）
         * - `'en-GB'` - 英语（英国）
         * - `'en-AU'` - 英语（澳大利亚）
         * - `'en-CA'` - 英语（加拿大）
         * - `'en-IE'` - 英语（爱尔兰）
         * - `'ja-JP'` - 日语（日本）
         * - `'ko-KR'` - 韩语（韩国）
         *
         * @defaultValue "en-US"
         */
        Netflix?: 'INHERIT' | 'AUTO' | 'zh-Hans-CN' | 'zh-Hans-SG' | 'zh-Hans-US' | 'zh-Hant-TW' | 'zh-Hant-HK' | 'yue-Hant-HK' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IE' | 'ja-JP' | 'ko-KR';
};
    /**
     * 启用的品牌
     *
     * 选择要注入的品牌，多个值以逗号分隔；自动选择注入位置，保留原站已有导航与卡片。
     *
     * @remarks
     *
     * Possible values:
     * - `'F1'` - F1（一级方程式赛车）
     * - `'MLS'` - MLS（Major League Soccer）
     * - `'MLB'` - MLB（Friday Night Baseball）
     * - `'Lumen'` - Lumen
     * - `'Netflix'` - Netflix
     *
     * @defaultValue ["F1","MLS","MLB","Lumen"]
     */
    Brands?: ('F1' | 'MLS' | 'MLB' | 'Lumen' | 'Netflix')[];
    /**
     * [Lumen] 搜索鉴权 X-Lumen-Key
     *
     * 可选，填写 Lumen 官方模块中 X-Lumen-Key 的值；留空时跳过 Lumen 影视搜索，不影响频道入口。
     *
     * @defaultValue ""
     */
    LumenKey?: string;
    /**
     * [储存] 配置类型
     *
     * 默认使用 PersistentStore，配置优先级为 database -> $argument -> PersistentStore (BoxJS)；选择 Argument 时为 database -> PersistentStore (BoxJS) -> $argument。
     *
     * @remarks
     *
     * Possible values:
     * - `'Argument'` - 优先使用 $argument，其次使用 PersistentStore (BoxJs)，最后使用 database.mjs 的默认配置
     * - `'PersistentStore'` - 优先使用 PersistentStore (BoxJS)，其次使用 $argument，最后使用 database.mjs 的默认配置
     * - `'database'` - 只使用脚本内置默认配置
     *
     * @defaultValue "PersistentStore"
     */
    Storage?: 'Argument' | 'PersistentStore' | 'database';
    /**
     * [调试] 日志等级
     *
     * 选择脚本日志的输出等级，低于所选等级的日志将全部输出。
     *
     * @remarks
     *
     * Possible values:
     * - `'OFF'` - 🔴 关闭
     * - `'ERROR'` - ❌ 错误
     * - `'WARN'` - ⚠️ 警告
     * - `'INFO'` - ℹ️ 信息
     * - `'DEBUG'` - 🅱️ 调试
     * - `'ALL'` - 全部
     *
     * @defaultValue "WARN"
     */
    LogLevel?: 'OFF' | 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'ALL';
}
