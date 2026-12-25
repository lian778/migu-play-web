import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPass17 } from './pass17.mjs'
const fixture = (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'pass17-'))
  t.after(() => rmSync(dataDir, { force: true, recursive: true }))
  const read = () =>
    createPass17({
      dataDir,
      check: (yes, code, msg) => {
        if (!yes) throw Object.assign(Error(msg), { code })
      },
    })
  return { read, dataDir }
}
test('全店会员机位共享同一份包月，无需玩家触发领取、购买或倒计时', (t) => {
  const { read } = fixture(t),
    shop = read()
  const first = shop(null, false)
  assert.deepEqual(first.games, ['lol', 'val', 'delta', 'naraka'])
  const next = shop({ ...first, type: 'configure', games: ['val', 'lol'], tier: '黄金' }, true)
  assert.deepEqual(shop(null, false), next)
  assert.deepEqual(read()(null, false), next)
  assert.deepEqual(next, { games: ['lol', 'val'], revision: 1, tier: '黄金' })
  assert.deepEqual(shop({ ...next, type: 'configure', games: [] }, true).games, [])
  assert.deepEqual(read()(null, false).games, [])
})
test('玩家、旧配置、未知游戏或档位均不得误改全店包月', (t) => {
  const shop = fixture(t).read(),
    action = { ...shop(), type: 'configure', games: ['delta'] }
  assert.throws(() => shop(action, false), { code: 403 })
  shop(action, true)
  assert.throws(() => shop(action, true), { code: 409 })
  for (const change of [
    { type: 'start' },
    { tier: 'unknown' },
    { games: ['unknown'] },
    { games: ['val', 'val'] },
    { games: 'lol' },
  ]) {
    assert.throws(() => shop({ ...action, revision: 1, ...change }, true), { code: 400 })
  }
  assert.deepEqual(shop().games, ['delta'])
})
test('配置损坏时不误发特权，也不覆盖原始文件', (t) => {
  const { read, dataDir } = fixture(t)
  writeFileSync(join(dataDir, 'store-subscriptions17.json'), '{}')
  assert.throws(() => read()(), { code: 503 })
})
