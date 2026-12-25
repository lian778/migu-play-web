import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seatPrefs } from './src/seatPrefs.js'
test('换座只转移有效的最近启动记录、画质备忘与工具栏顺序', () => {
  const result = seatPrefs({
    recent: ['lol', 'badGame', 'constructor', 'lol', 'val', 'delta', 'cs2', 'apex', 'pubg', 'naraka'],
    display8: {
      lol: ['1440p', '均衡', '165 FPS'],
      missing: ['1080p', '性能', '60 FPS'],
      delta: ['2160p', '错误', '144 FPS'],
      cs2: null,
    },
    desk9: ['steam', 'steam', 'x-/y', 'constructor', null, 'sound', ...Array(30).keys()].concat(
      Array.from({ length: 30 }, (_, i) => 'app' + i),
    ),
    partnerOrders: [{ id: 'private' }],
  })
  assert.deepEqual(result.recent, ['lol', 'val', 'delta', 'cs2', 'apex', 'pubg'])
  assert.deepEqual(result.display8, { lol: ['1440p', '均衡', '165 FPS'] })
  assert.deepEqual(result.desk9.slice(0, 3), ['steam', 'sound', 'app0'])
  assert.equal(result.desk9.length, 20)
  assert.equal(result.partnerOrders, undefined)
  assert.deepEqual(seatPrefs(JSON.parse(JSON.stringify(result))), result)
  assert.deepEqual(seatPrefs({}), { recent: [], display8: {}, desk9: undefined })
  assert.deepEqual(seatPrefs({ desk9: [] }).desk9, [])
})
test('换座只带走启动偏好，丢弃运行状态及陌生游戏', () => {
  const plan = { game: 'val', name: '上分', boost: true, warm: true, record: false }
  assert.deepEqual(seatPrefs({ plan: { ...plan, token: 'not-saved', boostState: 'on' } }).plan, plan)
  assert.equal(seatPrefs({ plan: { ...plan, game: 'constructor' } }).plan, undefined)
  assert.equal(seatPrefs({ plan: { ...plan, game: 'gta6' } }).plan.boost, false)
})

import { createBilling17 } from './billing17.mjs'
import { portable17, slots17 } from './src/profile17.js'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
function local(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'billing17-'))
  t.after(() => rmSync(dataDir, { recursive: true, force: true }))
  return () =>
    createBilling17({
      dataDir,
      keyOf: (k) => k,
      clock: Date.now,
      check: (x, s, m) => {
        if (!x) throw Object.assign(Error(m), { status: s })
      },
    })
}
test('档案仅同步个人偏好，过滤外部凭据、订单、聊天、硬件和非法游戏', () => {
  const prefs = portable17({
    profile: { name: '青柠', avatar: 3, password: 'demo' },
    gameAccounts: { steam: { token: 'demo' } },
    chat: 'demo',
    partnerOrders: [{ id: 'demo' }],
    games17: {
      val: { dpi: 800, sens: 0.42, record: true, session: 'demo' },
      unknown: {},
      lol: { dpi: 300 },
      steam1091500: { subtitles: false, boost: true },
    },
    playSave: slots17[1],
    desktop: {
      custom: '',
      icons: [
        { id: 'lol', slot: 1 },
        { id: 'val', slot: 1 },
      ],
    },
  })
  assert.doesNotMatch(JSON.stringify(prefs), /demo|unknown/)
  assert.equal(prefs.games17.val.sens, 0.42)
  assert.equal(prefs.games17.steam1091500.subtitles, false)
  assert.equal(prefs.games17.steam1091500.boost, false)
  assert.equal(prefs.desktop, undefined)
  assert.equal(prefs.playSave.slot, 1)
  assert.deepEqual(JSON.parse(JSON.stringify(portable17(prefs))), JSON.parse(JSON.stringify(prefs)))
})
test('计费会员换机后配置保留、兼容镜像仅生效一次、旧机不可读、冲突拒绝覆盖', (t) => {
  const factory = local(t),
    a = factory(),
    key = randomUUID(),
    other = randomUUID()
  const old = a.request(key)
  assert.notEqual(old.seat, a.request(other).seat)
  a.request(key, {
    type: 'update',
    version: 0,
    prefs: {
      nextImage: 'compat',
      fav: ['val'],
      games17: { val: { dpi: 1650 } },
      desktop: { custom: '', icons: [{ id: 'val', slot: 2 }] },
    },
  })
  assert.throws(() => a.request(key, { type: 'update', version: 0, prefs: {} }), { status: 409 })
  assert.throws(() => a.request(key, { type: 'move', version: 1, next: other }), { status: 409 })
  const command = { type: 'move', version: 1, next: randomUUID() }
  const { next } = a.request(key, command)
  const after = factory()
  assert.equal(after.resume(key, command), true)
  assert.equal(after.resume(key, { ...command, next: other }), false)
  assert.throws(() => after.request(key), { status: 401 })
  const loaded = after.request(next)
  assert.equal(old.member, loaded.member)
  assert.equal(loaded.environment, 'compat')
  assert.equal(loaded.prefs.nextImage, null)
  assert.equal(loaded.prefs.desktop.icons[0].slot, 2)
  assert.equal(loaded.prefs.games17.val.dpi, 1650)
  const x = after.request(next, { type: 'move', version: 1 })
  assert.equal(after.request(x.next).environment, 'base')
  assert.equal(after.resume(key, command), false)
  after.leave(x.next)
  assert.throws(() => after.request(x.next), { status: 401 })
  assert.deepEqual(after.request(randomUUID()).prefs, {})
})
