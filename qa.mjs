// 先运行 npm run build，再执行 node qa.mjs。使用全新浏览器上下文与临时存储，和体验区隔离。
import { strict as assert } from 'node:assert'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'

const project = fileURLToPath(new URL('.', import.meta.url))
const dist = join(project, 'dist')
if (!existsSync(join(dist, 'index.html'))) throw new Error('请先运行 npm run build 生成本地网页。')
const output = join(project, 'output', 'playwright')
mkdirSync(output, { recursive: true })
const scratch = mkdtempSync(join(tmpdir(), 'migu-two-players-'))
const failures = []
const roomTitle = '下班双排，打两把就走'
const question = '今晚两把极速，打完就散可以吗？'
const answer = '可以，我已上线，不用开麦。'
let server, browser, host, guest

const by = (scope, role, name) => scope.getByRole(role, { name, exact: typeof name === 'string' })
const click = (scope, name) => by(scope, 'button', name).click()
const visible = (item) => item.waitFor({ state: 'visible' })
const heading = (scope, name) => visible(by(scope, 'heading', name))
const text = (scope, name) => visible(scope.getByText(name, { exact: true }))
const dialog = (scope) => scope.getByRole('dialog')
const teamCard = (scope) => by(scope, 'button', new RegExp(roomTitle))
const screenshot = async (page, label, failed = false) => {
  if (!failed) await page.getByRole('status').waitFor({ state: 'hidden', timeout: 6000 })
  await page.screenshot({
    fullPage: true,
    animations: 'disabled',
    path: join(output, 'qa-' + label + '.png'),
    timeout: 8000,
  })
}
function observe(page) {
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push('HTTP ' + res.status() + ' ' + new URL(res.url()).pathname)
  })
}
async function sendChat(sender, receiver, message) {
  const field = by(sender, 'textbox', '给队友发消息')
  await field.fill(message)
  await click(sender, '发送')
  await Promise.all([text(sender, message), text(receiver, message)])
  assert.equal(await field.inputValue(), '')
}
async function approve() {
  await heading(host, '入队申请')
  await click(host, '同意入队')
  await Promise.all([heading(host, '人齐了，准备开玩'), heading(guest, '人齐了，准备开玩')])
}
async function launch() {
  try {
    return await chromium.launch({ headless: true, channel: 'chrome' })
  } catch {
    return await chromium.launch({ headless: true })
  }
}

try {
  // 本地重新构建时，仍能针对同一次构建的全部文件完成本轮验收。
  const distDir = join(scratch, 'dist')
  cpSync(dist, distDir, { recursive: true })
  server = createMiguServer({ distDir, dataDir: join(scratch, 'data') })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  browser = await launch()
  const ctx = await browser.newContext({
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 980 },
    deviceScaleFactor: 1,
  })
  ctx.setDefaultTimeout(12000)
  ctx.on('page', observe)
  host = await ctx.newPage()
  await host.goto(url)
  await text(host, '青柠')
  await click(host.getByRole('navigation'), '开黑大厅')
  await heading(host, '开黑大厅')
  await click(host, '发起招募')
  await by(dialog(host), 'textbox', '招募标题').fill(roomTitle)
  await by(dialog(host), 'combobox', /小队人数/).selectOption({ label: '2 人' })
  await click(dialog(host), '确认发布')
  await heading(host, '还差 1 位')
  await text(host, '青柠（我）')
  console.log('✓ 青柠发布一支真实双人队伍')

  guest = await ctx.newPage()
  await guest.goto(url+'?guest=1#lobby')
  await heading(guest, '开黑大厅')
  await text(guest, '小满')
  await guest.getByRole('checkbox', { name: '只看玩家招募' }).check()
  await visible(teamCard(guest))
  await text(teamCard(guest), '玩家招募')
  assert.equal(await guest.getByText('示例', { exact: true }).count(), 0)
  await screenshot(guest, '01-lobby')
  await teamCard(guest).click()
  await text(dialog(guest), '青柠')
  await click(dialog(guest), '申请加入')
  await heading(guest, '等待队长确认')
  await heading(host, '入队申请')
  await text(host, '小满')
  assert.equal(await by(guest, 'button', '同意入队').count(), 0)
  await screenshot(host, '02-request')
  await approve()
  await text(guest, '小满（我）')
  assert.equal(await by(guest, 'button', '解散小队').count(), 0)
  console.log('✓ 第二个窗口以小满身份申请，队长手动确认后两边同步入队')

  await sendChat(host, guest, question)
  await sendChat(guest, host, answer)
  await click(host, '我准备好了')
  await visible(by(host, 'button', '取消准备'))
  await text(guest, '已准备')
  await heading(guest, '人齐了，准备开玩')
  await click(guest, '我准备好了')
  await Promise.all([heading(host, '全员已准备'), heading(guest, '全员已准备')])
  for (const page of [host, guest]) {
    assert.equal(await page.getByText('已准备', { exact: true }).count(), 2)
  }
  await screenshot(host, '03-ready')
  await screenshot(guest, '04-chat')
  console.log('✓ 两条消息双向送达，两人先后确认后才显示全员已准备')

  await guest.reload()
  await heading(guest, '全员已准备')
  await text(guest, '小满（我）')
  await text(guest, question)
  await text(guest, answer)
  await click(guest, '退出')
  await click(dialog(guest), '确认退出')
  await heading(host, '还差 1 位')
  await heading(guest, '开黑大厅')
  await visible(teamCard(guest))
  assert.equal(await guest.getByText(question, { exact: true }).count(), 0)
  console.log('✓ 刷新后身份、消息和准备状态保留，退出后队长端重新显示空位')

  await teamCard(guest).click()
  await click(dialog(guest), '申请加入')
  await heading(guest, '等待队长确认')
  await approve()
  assert.equal(await guest.getByText(question, { exact: true }).count(), 0)
  await text(host, question)
  await click(host, '解散小队')
  await click(dialog(host), '解散')
  await heading(host, '开黑大厅')
  await heading(guest, '还没加入小队')
  await click(guest, '去大厅看看')
  await heading(guest, '开黑大厅')
  for (const page of [host, guest]) assert.equal(await teamCard(page).count(), 0)
  assert.deepEqual(failures, [])
  console.log('✓ 重新加入没有上次聊天，队长解散后两边招募均已移除')
  console.log('多人验收通过，截图在 output/playwright/qa-*.png')
} catch (error) {
  for (const [who, p] of [
    ['host', host],
    ['guest', guest],
  ]) {
    if (p && !p.isClosed()) await screenshot(p, 'failed-' + who, true).catch(() => {})
  }
  if (failures.length) console.error('浏览器异常', failures)
  throw error
} finally {
  await browser?.close()
  if (server?.listening) await new Promise((resolve) => server.close(resolve))
  rmSync(scratch, { recursive: true, force: true })
}
