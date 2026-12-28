import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
import { voiceScript202 } from './src/voiceScript202.js'

const root =
  process.env.MIGU_VOICE_DIR ||
  join(homedir(), 'Library', 'Application Support', 'migu-play-web', 'mila-voice')
const python = join(root, '.venv', 'bin', 'python')
const model = join(root, 'Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit')
const worker = fileURLToPath(new URL('./tools/mila-speaker.py', import.meta.url))
function launch() {
  if (
    process.env.MIGU_VOICE === 'off' ||
    !existsSync(python) ||
    !existsSync(join(model, 'model.safetensors')) ||
    !existsSync(join(model, 'speech_tokenizer', 'model.safetensors'))
  )
    return null
  return spawn(python, ['-I', '-u', worker, model], { stdio: ['pipe', 'pipe', 'ignore'] })
}

function reject(res, code) {
  if (res.destroyed || res.writableEnded) return
  if (res.headersSent) return res.destroy()
  res.writeHead(code, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: code === 400 ? '没有可播报的数据' : '本机语音暂不可用' }))
}

// One lazy worker per local menu. No disk cache, no free-form TTS endpoint.
export function createSpeaker202(start = launch, maxWait = 60000) {
  let child,
    idle,
    seq = 0
  const jobs = new Map()
  function retire() {
    clearTimeout(idle)
    const old = child
    child = null
    for (const job of jobs.values()) {
      clearTimeout(job.timer)
      reject(job.res, 503)
    }
    jobs.clear()
    old?.kill()
  }
  function standby() {
    clearTimeout(idle)
    if (child && !jobs.size) {
      idle = setTimeout(retire, 240000)
      idle.unref()
    }
  }
  function finish(id, cancel = false) {
    const job = jobs.get(id)
    if (!job) return
    clearTimeout(job.timer)
    jobs.delete(id)
    if (cancel && child?.stdin.writable) child.stdin.write(JSON.stringify({ cancel: id }) + '\n')
    standby()
  }
  function ready() {
    if (child) return true
    const proc = start()
    if (!proc) return false
    child = proc
    const failed = () => {
      if (child === proc) retire()
    }
    proc.once('exit', failed)
    proc.on('error', failed)
    proc.stdin.on('error', failed)
    const lines = createInterface({ input: proc.stdout })
    lines.on('error', failed)
    lines.on('line', (line) => {
      if (proc !== child) return
      let frame
      try {
        frame = JSON.parse(line)
      } catch {
        return failed()
      }
      const job = jobs.get(frame.id)
      if (!job) return
      const { res } = job
      if (frame.pcm) {
        if (!res.headersSent)
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'X-Migu-Voice': 'pcm-s16le-24000',
            'Cache-Control': 'no-store',
          })
        res.write(Buffer.from(frame.pcm, 'base64'))
        return
      }
      finish(frame.id)
      if (frame.done && res.headersSent) res.end()
      else reject(res, 503)
    })
    standby()
    return true
  }
  function clear(seat) {
    for (const [id, job] of jobs) {
      if (job.seat !== seat) continue
      finish(id, true)
      reject(job.res, 409)
    }
  }
  function respond(res, seat, packet) {
    if (packet.warm === true && Object.keys(packet).length === 1) {
      const available = ready()
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      return res.end(JSON.stringify({ available }))
    }
    const script = voiceScript202(packet)
    if (!script?.speech || script.speech.length > 140) return reject(res, 400)
    if (!ready()) return reject(res, 503)
    clear(seat)
    if (jobs.size >= 4) return reject(res, 429)
    clearTimeout(idle)
    const id = ++seq
    const timer = setTimeout(retire, maxWait)
    timer.unref()
    jobs.set(id, { res, seat, timer })
    res.once('close', () => finish(id, true))
    child.stdin.write(JSON.stringify({ id, speech: script.speech, tone: script.tone }) + '\n')
  }
  return { respond, clear, close: retire }
}
