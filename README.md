# 咪咕开玩 · 云网吧游戏菜单

玩家坐到一台陌生的电脑前，也能找到常玩的游戏、用上本店特权、带回自己的设置。对局中按需叫出助手，退游时就能看战绩变化和门店奖励。

**V20.2 · 米辣读懂这局 · 本地 Web 交互原型**　[产品定位](docs/product-positioning.md) · [逐版更新记录](CHANGELOG.md) · [V19 历史发行版](https://github.com/lian778/migu-play-web/releases/tag/v19.0.0)

![V20.2 首页。上方切换精选游戏，两排图标直达详情，常用客户端和工具放在下方。](docs/images/v201-home.jpg)

[跟着米辣走一遍](V20.2_体验指南.md) · [Steam 差评采样](docs/steam-reviews-v20.md) · [声音来源](public/art/mila20/voice/README.md)

在[英雄联盟战绩页](http://127.0.0.1:4198/#services/stats/lol)选一场，点「米辣点评」并打开喇叭。问「最近五把胜率多少？」，再接一句「那最近三把呢？」。数字会按当前玩家和筛选范围重算。点声波可以只听这一句。

15 款网游的点评、追问和游玩时长支持本机实时语音。当前演示 Mac 已配置 Serena，ZIP 不含语音模型。其他设备优先用本地普通话语音，无可用声线时保留字幕。详见[体验指南](V20.2_体验指南.md)。开场和礼包等固定场景继续使用预录声音。

| 看一眼再决定玩不玩 | 礼包先看内容再领 | 对着一局数据聊打法 |
| --- | --- | --- |
| [![差评集锦](docs/images/v201-reviews.jpg)](docs/images/v201-reviews.jpg) | [![礼包](docs/images/v201-gift.jpg)](docs/images/v201-gift.jpg) | [![战绩点评](docs/images/v202-roast.jpg)](docs/images/v202-roast.jpg) |

## 用一局《无畏契约》看懂产品

| 开局前 | 局内 | 退游后 |
| --- | --- | --- |
| [![战绩与本店挑战](docs/images/v201-val.jpg)](docs/images/v201-val.jpg) | [![无畏契约局内助手](docs/images/overlay.jpg)](docs/images/overlay.jpg) | [![赛后报告](docs/images/v202-recap.jpg)](docs/images/v202-recap.jpg) |
| 在详情页按地图看近 5 场表现，查看本店单局 20 杀挑战。 | 按 Alt + G 或 ⌥ G 呼出助手，看挑战进度、帧率和战绩。《英雄联盟》也支持这个入口。 | 退出后将本局战斗评分与此前 5 场对比。达标后可提交模拟战绩，核对网费。 |

游戏库有 104 个条目，含 1 个概念演示。15 款热门网游各有对应的分析指标。《无畏契约》和《英雄联盟》支持网页内局内助手。《DOTA 2》支持按好友 ID 查询 OpenDota 公开比赛。其他 14 款提供示例战绩和外部工具入口。

## 本地体验

使用 Node.js 22.12+ 或 24。以下两种方式任选其一。

**直接体验**　完整解压本地交付的 `migu_V20.2.zip`。内含网页构建结果和配套资源，保留目录结构后可直接运行下列入口。

| 入口 | macOS | Windows | 命令行 |
| --- | --- | --- | --- |
| 玩家 | 启动migu.command | start-windows.cmd | `node launch.mjs` |
| 店员 | 店员入口.command | staff-windows.cmd | `node launch.mjs --staff` |

**从源码运行**　在 V20.2 项目根目录执行以下命令。

```sh
npm ci
npm run build
npm test
node launch.mjs
```

服务启动后打开 [首页](http://127.0.0.1:4198/#home)、[战绩查询](http://127.0.0.1:4198/#services/stats) 或 [三角洲行动](http://127.0.0.1:4198/#game/delta)。保留终端窗口，需要调整门店活动时另开店员入口。演示完成请在右上角机位菜单中下机。

## 阅读路线

| 想了解 | 从这里开始 |
| --- | --- |
| 为何做云网吧菜单，门店和厂商如何衡量效果 | [产品定位与试点指标](docs/product-positioning.md) |
| 从首版到 V20.2 改过什么 | [23 份更新记录，含 V14.1](CHANGELOG.md) |
| 演示一次完整流程，核对修复和边界 | [V20.2 体验指南](V20.2_体验指南.md) · [V19 验收记录](V19_战绩查询与验收.md) |
| 哪些数据来自外部 | [战绩工具](战绩工具来源_V19.md) · [Steam 数据](Steam17.md) · [机位帧率导入](tools/机位帧率导入.md) |
| 接入和素材限制 | [合作准入](合作准入与核验依据.md) · [第三方许可与素材来源](LICENSES.md) |

本仓库用于内部产品演示。上机身份、门店包月、充值奖励、订单、KOOK 语音和对局过程均可模拟。示例曲线不代表真实机位性能。产品依赖本机 Node 服务及 `public/` 中的素材，单独打开 HTML 或仅部署静态页面无法完整运行。运行数据、机位凭据和店员入口不得提交。
