// 只使用临时目录与随机回环端口，测试不会修改演示数据或使用正式服务。
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMiguServer } from './server.mjs'

const squad = {
  type: 'create',
  game: 'val',
  title: '下班后只打一局',
  mode: '极速模式',
  voice: false,
  style: '轻松娱乐',
  cap: 5,
}

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'migu-local-'))
  const dataDir = join(root, 'data'),
    distDir = join(root, 'dist')
  let now = Date.now(),
    server,
    base
  async function close() {
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
  }
  async function start() {
    await close()
    server = createMiguServer({ dataDir, distDir, clock: () => now })
    await new Promise((resolve, reject) => server.on('error', reject).listen(0, '127.0.0.1', resolve))
    base = 'http://127.0.0.1:' + server.address().port
  }
  t.after(async () => {
    await close()
    rmSync(root, { recursive: true, force: true })
  })
  await start()
  const request = (path, init) => fetch(base + path, init)
  function user(key = randomUUID()) {
    const dispatch = async (action, expected = 200) => {
      const response = await request(action ? '/api/action' : '/api/state', {
        method: action ? 'POST' : 'GET',
        headers: { 'X-Player': key, 'Content-Type': 'application/json', Origin: base },
        body: action ? JSON.stringify(action) : undefined,
      })
      const payload = await response.json()
      assert.ok([expected].flat().includes(response.status), payload.error || JSON.stringify(action))
      if (response.status !== 200) assert.ok(payload.error)
      return payload
    }
    return Object.assign(dispatch, { key })
  }
  return { dataDir, distDir, request, user, start, tick: (ms) => (now += ms) }
}

test('独立身份与种子队：入队、准备、退出及座位回收', async (t) => {
  const { user } = await fixture(t),
    a = user(),
    b = user()
  const x = await a(),
    y = await b()
  assert.equal(x.me.name, '青柠')
  assert.equal(x.me.avatar, 0)
  assert.notEqual(x.me.id, y.me.id)
  assert.notEqual(x.me.name, y.me.name)
  assert.ok(!JSON.stringify(x).includes(a.key))
  assert.equal(x.rooms.length, 5)
  const room = x.rooms[0]
  assert.equal(room.game, 'val')
  assert.equal(room.members.length, 4)
  assert.equal(room.cap, 5)
  assert.equal(room.demo, true)
  assert.equal(room.voice, false)
  const apply = { type: 'apply', roomId: room.id }
  let state = await a(apply)
  assert.equal(state.rooms[0].members.length, 5)
  assert.equal(state.rooms[0].members.at(-1).ready, false)
  assert.equal(state.pending.length, 0)
  await b(apply, 409)
  state = await a({ type: 'ready', ready: true })
  assert.ok(state.rooms[0].members.every((p) => p.ready))
  await a({ type: 'disband' }, 403)
  await a({ type: 'chat', text: '演示的上一位玩家' })
  await a({ type: 'leave' })
  assert.equal((await b()).rooms[0].members.length, 4)
  assert.ok(!JSON.stringify(await b(apply)).includes('上一位玩家'))
})

test('真人申请、撤回、拒绝和资料更新均由服务端裁决，候选人仅队长可见', async (t) => {
  const { user } = await fixture(t),
    a = user(),
    b = user(),
    c = user()
  const x = await a(squad),
    roomId = x.rooms[0].id
  assert.equal(x.rooms[0].demo, false)
  assert.equal(x.rooms[0].hostId, x.me.id)
  await a(squad, 409)
  const apply = { type: 'apply', roomId }
  assert.deepEqual((await b(apply)).pending, [roomId])
  await b(apply)
  assert.equal((await a()).requests.length, 1)
  assert.deepEqual((await c()).requests, [])
  assert.deepEqual((await c()).pending, [])
  const requestId = (await a()).requests[0].id
  await c({ type: 'accept', requestId }, 403)
  await c({ type: 'cancel', roomId }, 409)
  await b({ type: 'cancel', roomId })
  assert.deepEqual((await a()).requests, [])
  await a({ type: 'accept', requestId }, 409)
  await b(apply)
  await b({ type: 'profile', name: '小熊', avatar: 11 })
  const q = (await a()).requests[0]
  assert.equal(q.player.name, '小熊')
  assert.ok(!JSON.stringify(q).includes(b.key))
  await a({ type: 'reject', requestId: q.id })
  const declined = await b()
  assert.match(declined.notice, /未接受/)
  assert.equal(declined.pending.length, 0)
  assert.equal((await b()).notice, undefined)
})

test('并发同意最后一个空位只成功一次，入队后撤销其他申请', async (t) => {
  const { user } = await fixture(t),
    a = user(),
    b = user(),
    c = user(),
    d = user()
  const roomId = (await a({ ...squad, cap: 2 })).rooms[0].id
  const other = (await d(squad)).rooms[0].id
  for (const player of [b, c]) {
    await player({ type: 'apply', roomId: other })
    await player({ type: 'apply', roomId })
  }
  const { requests } = await a()
  assert.equal(requests.length, 2)
  const result = await Promise.all(requests.map((q) => a({ type: 'accept', requestId: q.id }, [200, 409])))
  assert.equal(result.filter((r) => !r.error).length, 1)
  const final = await a()
  assert.equal(final.rooms.find((r) => r.id === roomId).members.length, 2)
  assert.deepEqual(final.requests, [])
  assert.equal((await d()).requests.length, 1)
  const bs = await b(),
    cs = await c()
  assert.ok([bs, cs].some((p) => p.notice.includes('已满员') && p.pending[0] === other))
  assert.ok([bs, cs].some((p) => p.notice.includes('已加入') && !p.pending.length))
})

test('队内聊天、资料、准备状态和队长交接可跨请求及进程重启保存', async (t) => {
  const { user, start, dataDir } = await fixture(t),
    a = user(),
    b = user(),
    c = user()
  const roomId = (await a(squad)).rooms[0].id
  const apply = { type: 'apply', roomId }
  const y = await b(apply)
  await a({ type: 'chat', text: '入队前的消息' })
  const accepted = await a({ type: 'accept', requestId: (await a()).requests[0].id })
  assert.equal(accepted.rooms[0].members[1].id, y.me.id)
  assert.ok(!(await b()).messages.some((m) => m.text === '入队前的消息'))
  await b({ type: 'profile', name: '  可可  ', avatar: 7 })
  await b({ type: 'chat', text: '   大家好！   ' })
  await b({ type: 'ready', ready: true })
  const outsider = await c(apply)
  assert.deepEqual(outsider.messages, [])
  assert.ok(!JSON.stringify(outsider).includes('大家好！'))
  assert.ok(outsider.rooms.every((r) => !Object.hasOwn(r, 'messages')))
  await b({ type: 'disband' }, 403)
  const saved = readFileSync(join(dataDir, 'rooms.json'), 'utf8')
  for (const actor of [a, b, c]) assert.ok(!saved.includes(actor.key))
  await start()
  const state = await a()
  assert.equal(state.messages.at(-1).text, '大家好！')
  assert.equal(state.messages.at(-1).name, '可可')
  assert.equal(state.rooms[0].members[1].avatar, 7)
  assert.equal(state.rooms[0].members[1].ready, true)
  assert.equal(state.requests.length, 1)
  assert.equal((await b()).requests.length, 0)
  const gone = await a({ type: 'leave' })
  assert.equal(gone.messages.length, 0)
  const newHost = await b()
  assert.equal(newHost.rooms[0].hostId, newHost.me.id)
  assert.equal(newHost.requests.length, 1)
  await b({ type: 'disband' })
  assert.match((await c()).notice, /已解散/)
  assert.ok(!(await a()).rooms.some((r) => r.id === roomId))
})

test('下机清理自己的资料和消息，不清除队友数据；不活跃会话自动过期', async (t) => {
  const { user, tick, dataDir } = await fixture(t),
    a = user(),
    b = user()
  const roomId = (await a(squad)).rooms[0].id
  const before = await b({ type: 'apply', roomId })
  await a({ type: 'accept', requestId: (await a()).requests[0].id })
  await a({ type: 'chat', text: '这条要留下' })
  await b({ type: 'chat', text: '这条要移除' })
  const after = await b({ type: 'reset' })
  assert.notEqual(after.me.id, before.me.id)
  assert.deepEqual(after.messages, [])
  const still = await a()
  assert.equal(still.rooms[0].members.length, 1)
  assert.ok(still.messages.some((m) => m.text === '这条要留下'))
  assert.ok(!readFileSync(join(dataDir, 'rooms.json'), 'utf8').includes('这条要移除'))
  tick(15 * 60 * 1000)
  await b()
  tick(16 * 60 * 1000)
  const fresh = await b()
  assert.equal(fresh.me.id, after.me.id)
  assert.ok(fresh.rooms.every((r) => r.id !== roomId))
  assert.notEqual((await a()).me.id, still.me.id)
})

test('输入校验、同源、静态文件范围及构建产物联通', async (t) => {
  const { request, user, distDir, dataDir } = await fixture(t),
    a = user()
  for (const bad of [
    { game: 'other' },
    { game: 'delta', cap: 4 },
    { cap: 1 },
    { voice: 'true' },
    { title: '   ' },
    { mode: '\n' },
    { style: 'x'.repeat(21) },
  ])
    await a({ ...squad, ...bad }, 400)
  await a({ type: 'ready', ready: true }, 409)
  await a({ type: 'chat', text: 'hello' }, 409)
  await a({ type: 'profile', name: '昵称', avatar: 12 }, 400)
  await a({ type: 'apply', roomId: 'missing' }, 404)
  await a(squad)
  await a({ type: 'ready', ready: 1 }, 400)
  await a({ type: 'chat', text: ' '.repeat(10) }, 400)
  await a({ type: 'chat', text: 'x'.repeat(301) }, 400)
  await a({ type: 'chat', text: 'x'.repeat(17000) }, 413)
  await a({ type: 'no-such-action' }, 400)
  assert.equal((await request('/api/state')).status, 401)
  assert.equal((await request('/api/state', { headers: { 'X-Player': 'not-a-uuid' } })).status, 401)
  assert.equal(
    (await request('/api/state', { headers: { Origin: 'https://invalid.example', 'X-Player': a.key } }))
      .status,
    403,
  )
  assert.equal(
    (await request('/api/action', { headers: { 'X-Player': a.key }, method: 'POST', body: 'no' })).status,
    415,
  )
  mkdirSync(distDir)
  writeFileSync(join(distDir, 'index.html'), '<main>咪咕</main>')
  writeFileSync(join(distDir, 'app.js'), 'true')
  symlinkSync(join(dataDir, 'rooms.json'), join(distDir, 'secret.json'))
  assert.equal(await (await request('/')).text(), '<main>咪咕</main>')
  assert.equal(await (await request('/hall?room=1')).text(), '<main>咪咕</main>')
  assert.equal(await (await request('/app.js')).text(), 'true')
  for (const path of [
    '/secret.json',
    '/.data/rooms.json',
    '/missing.webp',
    '/%2e%2e%2fdata%2frooms.json',
    '/server.mjs',
  ])
    assert.equal((await request(path)).status, 404)
})

test('离队再加入只看本次聊天，原有队员仍能查看自己参与过的消息', async (t) => {
  const { user } = await fixture(t),
    a = user(),
    b = user()
  const roomId = (await a(squad)).rooms[0].id
  const joinOnce = async () => {
    await b({ type: 'apply', roomId })
    await a({ type: 'accept', requestId: (await a()).requests[0].id })
  }
  await joinOnce()
  await b({ type: 'chat', text: '第一次入队' })
  await b({ type: 'leave' })
  await a({ type: 'chat', text: '队友离开期间' })
  await joinOnce()
  const mine = (await a()).messages.filter((m) => !m.system)
  assert.deepEqual(
    mine.map((m) => m.text),
    ['第一次入队', '队友离开期间'],
  )
  assert.equal((await b()).messages.filter((m) => !m.system).length, 0)
})

import { catalog, findGame, parse, scoreGame, matchGame } from './src/data.js'
test('同店招募逐款核对，拒绝单人和不适用的组队人数', async (t) => {
  const { user } = await fixture(t),
    player = user()
  assert.ok(catalog.length > 50)
  for (const g of catalog) {
    const create = { ...squad, game: g.id, mode: g.modes[0], cap: Math.max(2, g.cap) }
    if (g.cap === 1) {
      await player(create, 400)
      continue
    }
    const st = await player(create)
    assert.equal(st.rooms.find((r) => r.hostId === st.me.id).game, g.id)
    await player({ type: 'disband' })
  }
  for (const [game, mode, cap] of [
    ['rocket', '双打', 3],
    ['val', '竞技模式', 4],
    ['lol', '排位赛', 4],
  ]) {
    await player({ ...squad, game, mode, cap }, 400)
  }
})
test('游戏标题、英文名和别名的精确搜索优先于部分匹配', () => {
  for (const g of catalog)
    for (const title of [g.name, g.en, ...g.alias]) {
      const list = catalog
        .filter((x) => matchGame(x, title))
        .sort((a, b) => scoreGame(b, title) - scoreGame(a, title))
      assert.equal(list[0]?.id, g.id, title)
      assert.equal(findGame(title)?.id, g.id, title)
    }
  assert.equal(parse('找双人成行队友').count, 1)
  assert.equal(parse('地平线5用蓝色车漆').name, 'steam1551360')
})
