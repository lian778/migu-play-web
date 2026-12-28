import { spawn } from 'node:child_process'
import { createMiguServer, localDataDir17 } from './server.mjs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
const project = fileURLToPath(new URL('.', import.meta.url))
const port = Number(process.env.PORT || 4199)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('无效端口')
const url = 'http://127.0.0.1:' + port + '/'
const check = async () => {
  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(1500) })
    return resp.ok && (await resp.text()).includes('<title>migu V20.3')
  } catch {
    return false
  }
}
function show() {
  const staff = process.argv.includes('--staff')
  const entry = join(localDataDir17, '店员入口.html')
  if (staff && !existsSync(entry)) {
    console.error('当前端口已由另一份 V20.3 占用。请从正在运行的那份目录打开店员入口，或换一个 PORT。')
    process.exitCode = 1
    return
  }
  const target = staff ? pathToFileURL(entry).href : url
  console.log('浏览器打开 ' + target)
  if (process.argv.includes('--no-browser')) return
  const [bin, ...args] =
    process.platform === 'darwin'
      ? ['open', target]
      : process.platform === 'win32'
        ? ['rundll32.exe', 'url.dll,FileProtocolHandler', target]
        : ['xdg-open', target]
  const child = spawn(bin, args, { stdio: 'ignore', detached: true })
  child.on('error', () => console.log('请复制上方网址至浏览器。'))
  child.unref()
}
if (!existsSync(join(project, 'dist/index.html'))) throw new Error('缺少 dist 目录，请解压完整体验包。')
if (await check()) show()
else {
  const srv = createMiguServer()
  srv.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? '端口已被占用，请设置其他 PORT。' : error.message)
    process.exitCode = 1
  })
  srv.listen(port, '127.0.0.1', () => {
    srv.writeStaffEntry()
    console.log('migu · 本机体验。请保留此窗口，按 Ctrl+C 结束。')
    show()
  })
}
