# 游戏视频来源与播放检查

核对日期为 2026 年 12 月 15 日。链接指向发行方在官网或商店公开提供的资源，体验包未收录这些视频文件。画面可能与不同地区或当前版本不一致。链接可能调整，正式发布前需另行确认内容授权和外链许可。

| 游戏与来源页 | 官方视频 | 时长 | 起播检查 | 预览起点检查 |
| --- | --- | ---: | --- | --- |
| [无畏契约 · 官方首页短片](https://playvalorant.com/en-us/) | [Riot 首页动画](https://cmsassets.rgpub.io/sanity/files/dsfx7636/news_live/74d9d9fd8664d1c431b4b82d007f968eacb3e8b4.mp4?accountingTag=VAL) | 10.93 秒 | 0.35 秒，16 帧 | 1.27 秒，43 帧 |
| [英雄联盟 · 阿狸实机演示](https://www.leagueoflegends.com/en-us/champions/ahri/) | [Riot 英雄演示](https://lol.dyn.riotcdn.net/x/videos/champion-abilities/0103/ability_0103_R1.mp4) | 9.37 秒 | 0.37 秒，16 帧 | 1.27 秒，13 帧 |
| [火箭联盟 · 第 24 赛季实机预告](https://store.steampowered.com/app/252950/) | [Steam · Rocket League® - Season 24 | Gameplay Trailer · 257427889](https://video.akamai.steamstatic.com/store_trailers/252950/1639996300/b675c8c00be8662f5f9fb2b2de4cd4bb51618f14/1789681434/hls_264_master.m3u8?t=1789756583) | 87.87 秒 | 0.71 秒，26 帧 | 13.52 秒，21 帧 |
| [永劫无间 · 五周年动画短片](https://store.steampowered.com/app/1203220/) | [Steam · 五周年英文CG · 257369401](https://video.akamai.steamstatic.com/store_trailers/1203220/472933938/2bf8903b9478708b9852ee589f50a9425ccd6251/1782965819/hls_264_master.m3u8?t=1782972134) | 579.53 秒 | 0.71 秒，48 帧 | 13.53 秒，37 帧 |
| [三角洲行动 · 游戏预告](https://store.steampowered.com/app/2507950/) | [Steam · Game Trailer · 257047545](https://video.akamai.steamstatic.com/store_trailers/2507950/742682/829efbd5da9276c80438377193e0ef11470fc82a/1750816008/hls_264_master.m3u8?t=1729651082) | 86.04 秒 | 0.70 秒，48 帧 | 13.50 秒，37 帧 |

## 验证条件

在 macOS 上用 Playwright 驱动 Chrome 159，从本机 HTTP 页面静音播放。第一轮从开头播放，第二轮从短片的第 1 秒或 Steam 视频的第 13 秒起播。记录停止时的播放位置和浏览器统计的总视频帧数，并核对画面。5 个来源都出现了实际画面和时间推进，预览采样时也检测到音频解码。仅检查上述片段，未完整下载或看完影片。

- 两个 Riot 视频直接交给标准 video 元素，不设 crossOrigin。浏览器收到 HTTP 206 和 video/mp4。带 Origin 的 HEAD 请求中，无畏契约没有声明 Access-Control-Allow-Origin，英雄联盟返回星号。不能依赖无畏契约的链接做跨域脚本读取。
- 三个 Steam 视频使用商店 appdetails 的 movies.hls_h264 字段。用 hls.js 1.7.5 在 Chrome 播放，主清单、变体和实际取到的媒体片段均返回 HTTP 200，Access-Control-Allow-Origin 为星号。检查时自动选中 854 × 480 清晰度。
- 英雄联盟链接是阿狸技能画面的短演示，来源于 Riot 的 0103 号英雄资源。无畏契约采用官网首页背景动画。两条均为短预览。
