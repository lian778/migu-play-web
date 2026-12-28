// The worker produces little-endian mono PCM, one chunk at a time. A request owns
// its playback clock, its queue and its abort signal. No utterances go into storage.
const rate = 24000
export const voiceKey = (line) => (typeof line === 'string' ? line : line?.key)
function post(token, packet, signal) {
  return fetch('/api/mila-voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Player': token },
    body: JSON.stringify(packet),
    cache: 'no-store',
    signal,
  })
}
export function warm202(token) {
  post(token, { warm: true }, AbortSignal.timeout(5000)).catch(() => {})
}

export function createLive202(token, line, cache, fallback) {
  const controller = new AbortController()
  const { signal } = controller
  const nodes = new Set()
  let ctx,
    local,
    first,
    until = 0,
    finished = false,
    heard = false,
    startTimer
  const track = {
    dataset: { line: line.key },
    levels: '',
    volume: 1,
    get currentTime() {
      return first == null ? 0 : Math.max(0, ctx.currentTime - first)
    },
    pause() {
      clearTimeout(startTimer)
      controller.abort()
      if (local) {
        local.onend = local.onerror = local.onstart = null
        window.speechSynthesis.cancel()
      }
      for (const node of nodes) node.stop()
      nodes.clear()
      ctx?.close().catch(() => {})
    },
    async play() {
      ctx = new AudioContext()
      await Promise.race([
        ctx.resume(),
        new Promise((_, reject) => {
          const timer = setTimeout(() => reject(Error('audio suspended')), 2300)
          signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
        }),
      ])
      if (signal.aborted) return
      const saved = cache.get(line.key)
      if (saved) {
        for (const chunk of saved) enqueue(chunk)
      } else {
        const response = await post(token, line.packet, signal)
        if (signal.aborted) return
        if (response.status === 503) return nativeVoice()
        if (!response.ok || response.headers.get('X-Migu-Voice') !== 'pcm-s16le-24000')
          throw Error('voice unavailable')
        const reader = response.body.getReader()
        let tail = new Uint8Array(0)
        const chunks = []
        for (;;) {
          const { done, value } = await reader.read()
          if (signal.aborted) return
          if (done) break
          const next = new Uint8Array(tail.length + value.length)
          next.set(tail)
          next.set(value, tail.length)
          // Network reads need not split at sample boundaries. Keep 50 ms meter bins intact.
          const end = next.length - (next.length % 2400)
          if (end) {
            const block = new Int16Array(next.buffer, 0, end / 2)
            chunks.push(block)
            enqueue(block)
          }
          tail = next.slice(end)
        }
        if (tail.length % 2) throw Error('truncated audio')
        if (tail.length) {
          const last = new Int16Array(tail.buffer)
          chunks.push(last)
          enqueue(last)
        }
        if (!chunks.length) throw Error('empty audio')
        if (cache.size >= 12) cache.delete(cache.keys().next().value)
        cache.set(line.key, chunks)
      }
      finished = true
      if (!nodes.size) track.onended?.()
    },
  }

  async function nativeVoice() {
    // On a cold browser the OS can report its voices asynchronously.
    // Never send a game history to a network speech service.
    const synth = window.speechSynthesis
    if (!synth) throw Error('no speech synthesis')
    const findVoice = () =>
      synth.getVoices().find((v) => v.localService && /^zh[-_](?:CN|Hans)/i.test(v.lang))
    let voice = findVoice()
    if (!voice) {
      await new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer)
          synth.removeEventListener('voiceschanged', finish)
          signal.removeEventListener('abort', finish)
          resolve()
        }
        const timer = setTimeout(finish, 650)
        signal.addEventListener('abort', finish, { once: true })
        synth.addEventListener('voiceschanged', finish)
      })
      if (signal.aborted) return
      voice = findVoice()
    }
    if (!voice) throw Error('no local speaker')
    local = new SpeechSynthesisUtterance(line.speech)
    local.voice = voice
    local.lang = voice.lang
    local.volume = track.volume
    startTimer = setTimeout(() => track.onerror?.(), 6000)
    local.onstart = () => {
      clearTimeout(startTimer)
      track.onplaying?.()
    }
    local.onend = () => track.onended?.()
    local.onerror = () => track.onerror?.()
    fallback()
    synth.speak(local)
  }
  function enqueue(samples) {
    if (signal.aborted || samples.length === 0) return
    const buffer = ctx.createBuffer(1, samples.length, rate)
    const data = buffer.getChannelData(0)
    let sum = 0
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i] / 32768
      data[i] = v * track.volume
      sum += v * v
      if ((i + 1) % 1200 === 0 || i + 1 === samples.length) {
        const db = 10 * Math.log10(sum / ((i % 1200) + 1))
        track.levels += Math.min(15, Math.max(0, Math.round((db + 46) / 2.3))).toString(16)
        sum = 0
      }
    }
    const node = ctx.createBufferSource()
    node.buffer = buffer
    node.connect(ctx.destination)
    nodes.add(node)
    node.onended = () => {
      nodes.delete(node)
      if (finished && !nodes.size && !signal.aborted) track.onended?.()
    }
    if (!heard) {
      heard = true
      // A little headroom for variable token speed on a busy seat.
      const lead = cache.has(line.key) ? 0.025 : 0.38
      first = until = ctx.currentTime + lead
      startTimer = setTimeout(() => {
        if (!signal.aborted) track.onplaying?.()
      }, lead * 1000)
    }
    const at = Math.max(ctx.currentTime, until)
    if (at > until) first += at - until
    node.start(at)
    until = at + buffer.duration
  }
  return track
}
