# 米辣的中文配音

本目录存放 28 条本地合成的普通话短句。台词以 `src/lines20.js` 中的 `lines20` 为准，每个键对应一个同名 MP3 文件。界面按需播放，旁白无需实时联网合成。

- 使用 [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的预置中文女声 `zf_044`，在 [sherpa-onnx 的音色表](https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_1.html) 中对应 `sid=28`。未使用主播录音或声纹克隆。
- 模型和词典来自 [sherpa-onnx 的 GitHub 发布包](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_1.tar.bz2)。模型包内许可证为 Apache 2.0。仓库只包含渲染结果。
- 使用 sherpa-onnx 2.0.4 的 OfflineTts 在 CPU 上分句合成，按语气调整停顿、语速与音高，修正“你打的哪是急停”中的“的”读音。使用 FFmpeg 做响度归一，导出 24 kHz 单声道、112 kbps 的 MP3。
