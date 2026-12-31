# 咪咕开玩 · 云网吧游戏菜单

玩家坐到一台陌生的电脑前，也能找到常玩的游戏、用上本店特权、带回自己的设置。对局中按需叫出助手，退游时就能看战绩变化和门店奖励。

**V21 · 赛后再来一局**　[下载体验包](https://github.com/lian778/migu-play-web/releases/download/v21.0.0/migu_V21.zip) · [发行说明](https://github.com/lian778/migu-play-web/releases/tag/v21.0.0) · [产品定位](docs/product-positioning.md) · [V1 至 V21 迭代记录](CHANGELOG.md)

**本地 Web 演示**　解压后使用 Node.js 22.12+ 或 24 启动。[运行方法](#本地体验)里的启动器会打开菜单，下面的试玩链接仅在本机服务运行时有效。战绩、对局和网费均为模拟，语音模型需另行配置。

[试玩无畏契约](http://127.0.0.1:4200/#game/val) · [试玩英雄联盟](http://127.0.0.1:4200/#game/lol) · [V21 体验指南](V21_体验指南.md)

启动时打开米辣语音，局内按 Alt + G 或 ⌥ G 选择战绩，退出后听点评、核对网费和本店活动榜。无畏契约可先用 19 杀上榜，再来一局冲 23 杀。英雄联盟可对比 11 次击杀和一次五杀。名次跟随会员实际提交的模拟战绩。

![V21 赛后反馈](docs/images/v21-lol.jpg)

## 从 V19 到 V21

| 版本 | 玩家能做什么 |
| --- | --- |
| [V19](CHANGELOG.md#v19) | 在开局前、局内和退出后查同一款游戏的战绩。 |
| [V20](CHANGELOG.md#v20) | 找米辣聊表现、看 Steam 差评摘要、领游戏礼包。 |
| [V20.1](CHANGELOG.md#v201) | 单次试听或开启语音，继续追问下一局怎么打。 |
| [V20.2](CHANGELOG.md#v202) | 选择对局和统计范围，让米辣按这组数据回答。 |
| [V20.3](CHANGELOG.md#v203) | 按游戏筛选本店特权、挑战和礼包，查看进行中的目标。 |
| [V21](CHANGELOG.md#v21) | 退出后核对本局战绩、活动排名与奖励，带着目标再来一局。 |

## 发现本店玩法

[打开本机发现页](http://127.0.0.1:4200/#discover) · [项目复盘、实测结果和下轮优先级](V20.3_项目复盘与迭代建议.md)

![V20.3 发现页](docs/images/v203-discover.jpg)

在「发现 → 筛选游戏」选《无畏契约》，同屏查看本店挑战、自动生效的网吧特权和可领的热身训练包。打开挑战并提交未达标样例，到「进行中」看个人最佳和名次，点「继续挑战」可直接启动。店员可在「机房与服务 → 发现页互动」核对本机汇总，门店网费另记。演示服务重启会清空互动统计。

## 米辣与战绩

[V20.2 语音配置与历史体验指南](V20.2_体验指南.md) · [Steam 差评采样](docs/steam-reviews-v20.md) · [声音来源](public/art/mila20/voice/README.md)

在[英雄联盟战绩页](http://127.0.0.1:4200/#services/stats/lol)选一场，点「米辣点评」并打开喇叭。问「最近五把胜率多少？」，再接一句「那最近三把呢？」。数字会按当前玩家和筛选范围重算。点声波可以只听这一句。

15 款网游的点评、追问和游玩时长支持本机实时语音。当前演示 Mac 已配置 Serena，ZIP 不含语音模型。其他设备优先用本地普通话语音，无可用声线时保留字幕。详见[体验指南](V20.2_体验指南.md)。开场和礼包等固定场景继续使用预录声音。历史指南中的 4198 对应旧版，V20.3 使用 4199，V21 默认使用 4200。

| 看一眼再决定玩不玩 | 礼包先看内容再领 | 对着一局数据聊打法 |
| --- | --- | --- |
| [![差评集锦](docs/images/v201-reviews.jpg)](docs/images/v201-reviews.jpg) | [![礼包](docs/images/v201-gift.jpg)](docs/images/v201-gift.jpg) | [![战绩点评](docs/images/v202-roast.jpg)](docs/images/v202-roast.jpg) |

## 用一局《无畏契约》看懂产品

| 开局前 | 局内 | 退游后 |
| --- | --- | --- |
| [![战绩与本店挑战](docs/images/v201-val.jpg)](docs/images/v201-val.jpg) | [![无畏契约局内助手](docs/images/v21-overlay.jpg)](docs/images/v21-overlay.jpg) | [![赛后报告](docs/images/v21-val.jpg)](docs/images/v21-val.jpg) |
| 在详情页按地图看近 5 场表现，查看本店单局 20 杀挑战。 | 按 Alt + G 或 ⌥ G 呼出助手，看挑战进度、帧率和战绩。《英雄联盟》也支持这个入口。 | 退出后将本局战斗评分与此前 5 场对比。达标后可提交模拟战绩，核对网费。 |

游戏库有 104 个条目，含 1 个概念演示。15 款热门网游各有对应的分析指标。《无畏契约》和《英雄联盟》支持网页内局内助手。《DOTA 2》支持按好友 ID 查询 OpenDota 公开比赛。其他 14 款提供示例战绩和外部工具入口。

## 本地体验

使用 Node.js 22.12+ 或 24。以下两种方式任选其一。

**直接体验**　完整解压 [migu_V21.zip](https://github.com/lian778/migu-play-web/releases/download/v21.0.0/migu_V21.zip)，保留目录结构后使用下列入口。GitHub 自动生成的 Source code 压缩包需要按源码方式构建。

| 入口 | macOS | Windows | 命令行 |
| --- | --- | --- | --- |
| 玩家 | 启动migu.command | start-windows.cmd | `node launch.mjs` |
| 店员 | 店员入口.command | staff-windows.cmd | `node launch.mjs --staff` |

**从源码运行**　在 V21 项目根目录执行以下命令。

```sh
npm ci
npm run build
npm test
node launch.mjs
```

**macOS 后台启动（可选）**　使用主分支源码时，构建后可双击 [打开咪咕开玩.command](打开咪咕开玩.command) 代替 `node launch.mjs`。使用已发布的 v21.0.0 体验包时，请另存[启动器原文件](https://raw.githubusercontent.com/lian778/migu-play-web/main/打开咪咕开玩.command)到解压后的 `server.mjs` 同级目录，在该目录执行 `chmod +x 打开咪咕开玩.command` 后双击。

启动器会复用已运行的 V21 服务。由它新建的服务在关闭终端后仍可使用，重启电脑后再次双击即可。要停止后台服务，执行 `launchctl remove local.migu-play-web.v21`。若使用前台启动方式，请保留原终端窗口，按 Ctrl+C 停止。

服务启动后打开 [首页](http://127.0.0.1:4200/#home)、[战绩查询](http://127.0.0.1:4200/#services/stats) 或 [三角洲行动](http://127.0.0.1:4200/#game/delta)。需要调整门店活动时另开店员入口。演示完成请在右上角机位菜单中下机。

## 阅读路线

| 想了解 | 从这里开始 |
| --- | --- |
| 为何做云网吧菜单，门店和厂商如何衡量效果 | [产品定位与试点指标](docs/product-positioning.md) |
| 从首版到 V21 改过什么 | [25 份更新记录，含 V14.1](CHANGELOG.md) |
| 演示一次完整流程，核对修复和边界 | [V21 双游戏体验指南](V21_体验指南.md) · [V20.2 体验指南](V20.2_体验指南.md) · [V19 验收记录](V19_战绩查询与验收.md) |
| 哪些数据来自外部 | [战绩工具](战绩工具来源_V19.md) · [Steam 数据](Steam17.md) · [机位帧率导入](tools/机位帧率导入.md) |
| 接入和素材限制 | [合作准入](合作准入与核验依据.md) · [第三方许可与素材来源](LICENSES.md) |

本仓库用于内部产品演示。上机身份、门店包月、充值奖励、订单、KOOK 语音和对局过程均可模拟。示例曲线不代表真实机位性能。产品依赖本机 Node 服务及 `public/` 中的素材，单独打开 HTML 或仅部署静态页面无法完整运行。运行数据、机位凭据和店员入口不得提交。
