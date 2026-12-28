# 米辣的中文配音 · V20.1

开场、拆礼、战绩点评、下一局建议等 43 条语音选用 [Qwen3-TTS 1.7B CustomVoice](https://github.com/QwenLM/Qwen3-TTS) 的普通话预置音色 Serena。角色和对白是为演示编写的，未采集主播或玩家的声音。

制作使用 [MLX 8-bit 版本](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit) 和本机 mlx-audio 0.6.13。通过自然语言分别指导惊喜、打趣、鼓励和战术建议的语气。每次生成整句，保留自然停顿。出片仅做高通、响度整理和首尾留白，导出 24 kHz 单声道、112 kbps MP3。模型权重和生成环境不随项目分发。

- [试听打招呼](hi.mp3) · [二十杀](val.mp3) · [失利后](lose.mp3) · [赢下首轮对枪后](tip.mp3)
- [台词表](../../../../src/lines20.js) 里的键与文件名一一对应。页面按游戏、对局和提问选句，明细单独显示。
- 调整 MP3 后，安装 FFmpeg 并运行 `node tools/voice-envelope.mjs`。声波按每 50 毫秒的音量计算。运行 `npm run build`、`npm test` 和 `node qa-voice201.mjs` 核对台词、时长、解码和静音行为。

浏览器仅按需播放本机资源。音频请求不携带玩家输入和战绩，不需要麦克风或云端语音服务。
