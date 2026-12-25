// Only request published manifests and MP4 headers. Successful metadata is not evidence of decoding.
import { steam9 } from '../src/steam9.js'
import { steamFilms } from '../src/steamFilms.js'
import { coreFilms } from '../src/coreFilms.js'
import { gtaFilm } from '../src/playback.js'
import { games } from '../src/data.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const curl = promisify(execFile)
const films = { ...steamFilms, ...steam9, ...coreFilms, gta6: gtaFilm }
const queue = Object.keys(games),
  results = []
const get = async (url, head = false) => {
  const { stdout } = await curl(
    'curl',
    [
      '--fail',
      '-sSL',
      '--max-time',
      '10',
      '--retry',
      '1',
      ...(head ? ['-I'] : ['--max-filesize', '524288']),
      url,
    ],
    { maxBuffer: 524288 },
  )
  return stdout
}
async function scan(id) {
  const { url } = films[id]
  if (!/\.m3u8/.test(url)) {
    const head = await get(url, true)
    if (!/content-type:\s*(?:video\/mp4|application\/octet-stream)/i.test(head))
      throw Error('unexpected video MIME type')
    return 'MP4 headers'
  }
  const main = await get(url)
  const choices = main.split(/\r?\n/).filter((s) => s && !s.startsWith('#'))
  if (!main.startsWith('#EXTM3U') || !choices.length) throw Error('invalid master')
  const playlist = await get(new URL(choices[1] || choices[0], url).href)
  if (!playlist.startsWith('#EXTM3U') || !playlist.includes('#EXTINF')) throw Error('invalid variant')
  return 'HLS manifests'
}
async function worker() {
  while (queue.length) {
    let id = queue.shift()
    try {
      results.push({ id, ok: true, checked: await scan(id) })
    } catch (e) {
      results.push({ id, ok: false, error: e.message.slice(-140) })
    }
  }
}
await Promise.all([worker(), worker(), worker()])
const failed = results.filter((x) => !x.ok)
console.log(JSON.stringify({ time: new Date(), total: results.length, failed, results }, null, 2))
if (failed.length) process.exitCode = 1
