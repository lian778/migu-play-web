import { voiceScript202 } from '../src/voiceScript202.js'

// Only used by UI regression tests. To exercise the installed speaker as well,
// run the same suites with MIGU_REAL_TEST=1. Never used by the local launcher.
export function fixture202() {
  if (process.env.MIGU_REAL_TEST === '1') return undefined
  return {
    respond(res, seat, data) {
      if (data.warm) return res.end('{"available":true}')
      if (!voiceScript202(data)) {
        res.writeHead(400)
        res.end()
        return
      }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'X-Migu-Voice': 'pcm-s16le-24000' })
      res.end(Buffer.alloc(24000 * 2 * 5))
    },
    clear() {},
    close() {},
  }
}
