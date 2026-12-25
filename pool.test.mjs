import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPool } from './pool.mjs'

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'migu-pool-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  let now = 1000
  const restart = () => createPool(dir, () => now)
  let pool = restart()
  const use = (key, type = 'state', id, run) => {
    const state = pool(key, type === 'resume' ? { type, ids: id } : { type, id, run })
    assert.equal(state.used + state.free + state.reserve, 1000)
    assert.equal(state.limit, 850)
    assert.ok(state.free >= 0)
    assert.equal(
      state.used,
      state.base +
        state.items.reduce((sum, i) => sum + (['ready', 'loading'].includes(i.status) ? i.size : 0), 0),
    )
    return state
  }
  return {
    use,
    tick: (ms) => {
      now += ms
    },
    reboot: () => {
      pool = restart()
    },
  }
}
const a = 'session-x',
  b = 'session-y',
  nioh = 'steam1325200',
  tekken = 'steam1778820',
  cached = 'steam2420110'
test('预装目录独立。机房缓存可复用，不暴露其他玩家的身份', (t) => {
  const { use } = setup(t)
  assert.equal(use(a).free, 130)
  assert.throws(() => use(a, 'install', 'lol'))
  assert.throws(() => use(a, 'reclaim', nioh))
  assert.equal(use(a, 'install', cached).used, 720)
  assert.equal(use(b).items[1].mine, false)
  assert.ok(!JSON.stringify(use(b)).includes(a))
  assert.throws(() => use(b, 'remove', cached))
  assert.throws(() => use(b, 'reclaim', cached))
  assert.equal(use(b, 'install', cached).used, 720)
  assert.equal(use(a, 'release').used, 720)
  assert.equal(use(b).items[1].mine, true)
  assert.equal(use(b, 'remove', cached).used, 720)
  assert.equal(use(b, 'reclaim', cached).free, 280)
})
test('重复请求及两人共用一个 80 GB 下载，单人取消、重启服务仍可继续', (t) => {
  const { use, tick, reboot } = setup(t)
  assert.equal(use(a, 'install', nioh).free, 50)
  tick(2200)
  assert.equal(use(a, 'install', nioh).items[0].progress, 25)
  assert.equal(use(b, 'install', nioh).used, 800)
  assert.equal(use(a, 'remove', nioh).items[0].mine, false)
  reboot()
  assert.equal(use(b).items[0].progress, 25)
  assert.equal(use(b).items[0].mine, true)
  tick(7000)
  assert.equal(use(b).items[0].status, 'ready')
  assert.equal(use(a, 'install', nioh).items[0].progress, 100)
  assert.equal(use(a, 'release').used, 800)
  assert.equal(use(b, 'release').reclaimable, 430)
})
test('排队不占容量，同任务去重，回收后按先后顺序启动', (t) => {
  const { use } = setup(t)
  use(a, 'install', nioh)
  const small = 'steam601150'
  assert.equal(use(b, 'install', tekken).items[2].position, 1)
  assert.equal(use(a, 'install', tekken).items[2].position, 1)
  assert.equal(use(a, 'remove', tekken).items[2].position, 1)
  assert.equal(use(a, 'install', small).items[6].position, 2)
  assert.equal(use(a).free, 50)
  assert.throws(() => use(a, 'reclaim', nioh))
  const resumed = use(b, 'reclaim', cached)
  assert.equal(resumed.items[2].status, 'loading')
  assert.equal(resumed.items[6].status, 'loading')
  assert.equal(resumed.free, 65)
})
test('取消最后一个请求释放预占。断开后释放挂载，保留下载完成的副本', (t) => {
  const { use, tick } = setup(t)
  use(a, 'install', nioh)
  use(b, 'install', tekken)
  assert.equal(use(a, 'release').used, 820)
  assert.equal(use(b, 'remove', tekken).used, 720)
  use(b, 'install', nioh)
  tick(31 * 60000)
  assert.equal(use(a).items[0].canReclaim, true)
  assert.equal(use(b).items[0].mine, false)
})

test('换座只恢复已就绪副本，不自动申请下载或加入其他玩家队列', (t) => {
  const { use, tick } = setup(t)
  use(a, 'install', nioh)
  use(a, 'install', tekken)
  const restored = use(b, 'resume', [nioh, tekken, cached, cached, 'steam601150', 'lol'])
  assert.deepEqual(
    restored.items.filter((i) => i.mine).map((i) => i.id),
    [cached],
  )
  assert.equal(restored.free, 50)
  assert.equal(restored.items[6].status, 'available')
  tick(12000)
  use(b, 'resume', [nioh])
  assert.equal(use(b).items[0].mine, true)
  assert.equal(use(b).items[1].mine, true)
  use(b, 'release')
  use(a, 'reclaim', cached)
  assert.equal(use(b, 'resume', [cached]).items[1].mine, false)
  assert.throws(() => use(b, 'resume', true))
})

test('后台运行超过半小时，重启服务、关闭一人、取消安装均不能回收另一人仍在运行的共享文件', t=>{
  const {use,tick,reboot}=setup(t)
  const run = (id,action='play') => use(id,action,cached,id===a?'a'.repeat(36):'b'.repeat(36))
  use(a,'install',cached)
  run(a)
  run(b)
  use(a,'remove',cached)
  tick(31*60000)
  reboot()
  const get=()=>use('shop').items.find(i=>i.id===cached)
  assert.equal(get().running,2)
  assert.throws(()=>use('shop','reclaim',cached))
  run(a,'stop')
  assert.equal(get().running,1)
  assert.throws(()=>use('shop','reclaim',cached))
  use(b,'release')
  assert.equal(get().running,0)
  assert.equal(use('shop','reclaim',cached).free,280)
})
