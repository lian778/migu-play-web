"""Local MLX speaker for the menu. Only the Node process writes to this private pipe."""
import base64
import contextlib
import json
import os
import queue
import sys
import threading

os.environ.update(HF_HUB_OFFLINE="1", TOKENIZERS_PARALLELISM="false")
wire = sys.stdout
sys.stdout = sys.stderr  # third-party loader messages cannot become audio frames


def send(**event):
    wire.write(json.dumps(event, separators=(",", ":")) + "\n")
    wire.flush()


inbox = queue.Queue()
cancelled = set()


def listen():
    for line in sys.stdin:
        msg = json.loads(line)
        if "cancel" in msg:
            cancelled.add(msg["cancel"])
        else:
            inbox.put(msg)
    inbox.put(None)


def run():
    import mlx.core as mx
    import numpy as np
    from mlx_audio.tts.utils import load_model
    model = load_model(sys.argv[1])
    send(ready=True)
    directions = {
        "warm": "自然随口聊聊，亲切又有笑意。",
        "tease": "先有点惊讶，再忍着笑调侃朋友，最后语调轻轻上扬。",
        "cheer": "由衷地惊喜，语气明快，像刚看见了朋友的精彩操作。",
        "comfort": "轻声安慰朋友，先放松语气，再带笑给他打气。",
        "coach": "像熟人开黑，分享一个实用的小技巧，口语干脆轻快。",
    }
    while True:
        job = inbox.get()
        if job is None:
            break
        seq = job["id"]
        try:
            if seq not in cancelled:
                mx.random.seed(1762)
                cue = "年轻女生跟熟悉的队友开麦，日常口语，像坐在旁边聊天。" + directions[job["tone"]]
                stream = model.generate_custom_voice(
                    text=job["speech"], speaker="Serena", language="Chinese", instruct=cue,
                    temperature=.72, top_p=.94, top_k=40, max_tokens=200,
                    stream=True, streaming_interval=.8, verbose=False)
                with contextlib.closing(stream):
                    for part in stream:
                        if seq in cancelled:
                            break
                        if part.sample_rate != 24000:
                            raise ValueError("Unexpected sample rate")
                        audio = np.asarray(part.audio.astype(mx.float32)).reshape(-1)
                        if audio.size:
                            # Keep one fixed gain for the entire sentence, including pauses.
                            pcm = (np.tanh(audio * 1.15) * 32765).astype("<i2").tobytes()
                            send(id=seq, pcm=base64.b64encode(pcm).decode("ascii"))
            send(id=seq, done=True)
        except Exception as error:
            print(type(error).__name__, file=sys.stderr)
            send(id=seq, error=True)
        finally:
            cancelled.discard(seq)
            mx.clear_cache()


if __name__ == "__main__":
    threading.Thread(target=listen, daemon=True).start()
    run()
