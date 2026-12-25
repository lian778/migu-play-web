# Steam 口碑与同时在线

Steam 版游戏详情显示好评率、Steam 同时在线、时间与玩家评测入口。点击整行可查看具体来源，或打开 Steam 商店对应游戏的玩家评测。未关联 Steam 的版本不显示这一栏。

## 数据口径

- [Steam GetAppReviews](https://partner.steamgames.com/doc/webapi/IUserReviewsService) 返回的首屏汇总，默认 Steam 购买者、全部语言，按总推荐数除以总评测数向下取整为百分比。没有有效分母时不显示 0%。未使用已弃用的 [appreviews 入口](https://partner.steamgames.com/doc/store/getreviews)。不保存玩家名、作者身份或评论正文。
- [Steam GetNumberOfCurrentPlayers](https://partner.steamgames.com/doc/webapi/ISteamUserStats#GetNumberOfCurrentPlayers) 统计当时在 Steam 运行指定 App ID 的玩家。它与本店玩家数、全平台日活、24 小时峰值无关。
- 每个指标单独缓存并显示时间。详情页打开后自动请求。上游成功返回后，在线数最多每 90 秒请求一次，评测汇总最多每 30 分钟请求一次。匿名访问 Valve 可能命中其缓存。只向 Valve 发送应用 ID 和公开查询条件。请求超时、状态异常、数字缺失或限流时保留对应的上次记录及原时间，界面标为历史快照。客户端与菜单服务断开且无记录时，仅保留评测跳转。

## 随包快照

2026 年 12 月 22 日为当前目录的 98 款 Steam 游戏按 App ID 逐项核对名称与数据，保存在 steam17Sources.mjs。好评率来自 SteamDB 图表页的 review_percentage 字段，采用该站转录的 Steam 原始商店好评百分比，时间为页面读取时间。未使用 SteamDB 自有加权得分。人数来自 Steam Charts 的 playing 字段及其页面标注的采样时间。两个时间按北京时间分别显示。第三方页可能落后于 Steam 的公开接口。

以《赛博朋克 2077》为例，对照 [商店好评百分比](https://steamdb.info/app/1091500/charts/)、[人数历史样本](https://steamcharts.com/app/1091500) 和 [Steam 玩家评测](https://store.steampowered.com/app/1091500/?l=schinese#app_reviews_hash)。其他游戏的对应来源由弹窗按 App ID 生成。

## 验证

运行 `node --test steam17.test.mjs` 校验目录、快照、字段与限流处理，接口回包采用独立测试样本，未写入随包数据。运行 `node qa-steam17.mjs` 以本机 Chrome 检查 1440、780 与 390 像素宽度，覆盖三款 Steam 游戏、非 Steam 游戏、数据源弹窗、评测地址与网络中断。当前开发环境曾收到 Dota 2、CS2 的有效在线回包，也遇到 Steam 接口超时，评测接口的在线同步尚需在稳定网络验收。
