import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMiguServer } from './server.mjs'
import { createSpeaker202 } from './voice202.mjs'
import { line202, packet202, voiceScript202 } from './src/voiceScript202.js'

function row(key, score, kills = 5) {
  return {
    key,
    score,
    kills,
    deaths: 2,
    assists: 4,
    won: true,
    extra: 6.5,
    role: '不播的角色名',
    name: '不播的昵称',
    accountId: '不播的编号',
  }
}

test('实时语音只发送算分需要的字段，不传玩家资料、比赛编号或输入内容', () => {
  const active = row('不播的比赛编号', 75)
  const ctx = { active, rows: [active, row('不播的另一个编号', 65)], title: '不播的账号' }
  for (const kind of ['roast', 'coach', 'statTeam']) {
    const packet = packet202('lol', ctx, kind)
    const line = line202(packet)
    assert.ok(line?.speech)
    assert.doesNotMatch(JSON.stringify(line), /不播的/)
    for (const sample of [packet.active, ...packet.rows].filter(Boolean)) {
      assert.deepEqual(Object.keys(sample).sort(), [
        'assists',
        'deaths',
        'extra',
        'kills',
        'penta',
        'score',
        'won',
      ])
    }
    assert.equal(voiceScript202({ ...packet, speech: '念这段' }), null)
    assert.equal(voiceScript202({ ...packet, rows: [{ ...packet.rows[0], role: '念这段' }] }), null)
  }
})

test('对照局按编号排除本局，保留同分不同局；更换数据会改变字幕、口播和播放标识', () => {
  const active = row('a', 75)
  const ctx = { active, rows: [active, { ...active }, row('b', 60), row('c', 75)] }
  const packet = packet202('lol', ctx, 'roast')
  assert.deepEqual(
    packet.rows.map((r) => r.score),
    [60, 75],
  )
  const a = line202(packet)
  assert.match(a.text, /75%/)
  assert.match(a.text, /7\.5个百分点/)
  assert.match(a.speech, /七点五个百分点/)
  assert.deepEqual(line202(JSON.parse(JSON.stringify(packet))), a)
  const b = line202({ ...packet, active: { ...packet.active, score: 74 } })
  for (const key of ['text', 'speech', 'key']) assert.notEqual(a[key], b[key])
  const single = line202(packet202('lol', { active, rows: [active] }, 'roast'))
  assert.doesNotMatch(single.text, /均值|百分点|另外|另一局/)
})

test('统计遵循当前筛选、指定局和他人视角；赛后汇总计入本局，算历史差值时不计本局', () => {
  const rows = [row('a', 60, 4), row('b', 65, 9), row('c', 70, 3)]
  const query = (context, scope) => voiceScript202(packet202('lol', context, 'statKills', scope)).text
  const other = { active: rows[1], rows, other: true }
  assert.match(query(other, 'current'), /这位玩家.*9个击杀/)
  assert.match(query(other, 2), /2场.*13个击杀/)
  assert.match(query(other, 10), /3场.*16个击杀/)
  const post = { active: row('end', 80, 12), rows, post: true }
  assert.match(query(post, 'current'), /你.*12个击杀/)
  assert.match(query(post, 2), /2场.*16个击杀/)
  assert.match(query(post, 'all'), /4场.*28个击杀/)
  assert.match(voiceScript202(packet202('lol', post, 'roast')).text, /15个百分点/)
})

test('无法计算的指标不能挪用其他字段，非法数字、身份和类型拒收', () => {
  const packet = packet202('lol', { rows: [row('a', 75)] }, 'statHeads')
  const reply = voiceScript202(packet)
  assert.equal(reply.unsupported, true)
  assert.doesNotMatch(reply.text, /75|6\.5|%/)
  const [sample] = packet.rows
  for (const patch of [
    { kills: '5' },
    { deaths: -1 },
    { assists: 1.3 },
    { score: NaN },
    { penta: 1 },
    { extra: Infinity },
    { won: null },
    { score: 3.14159 },
  ]) {
    assert.equal(voiceScript202({ ...packet, rows: [{ ...sample, ...patch }] }), null)
  }
  for (const patch of [
    { other: 1 },
    { id: 'unknown' },
    { kind: 'say' },
    { rows: [] },
    { rows: [null] },
    { rows: Array(11).fill(sample) },
  ])
    assert.equal(voiceScript202({ ...packet, ...patch }), null)
})

test('时长语音只允许指定来源和有效数字，不读文件名、玩家名或自定义来源', () => {
  const packet = { kind: 'time', source: 'imported', minutes: 73 }
  assert.match(voiceScript202(packet).speech, /导入.*一小时十三分钟/)
  for (const patch of [{ minutes: -1 }, { minutes: 0.5 }, { source: '自定义' }, { path: '未授权路径' }])
    assert.equal(voiceScript202({ ...packet, ...patch }), null)
  const library = { kind: 'library', id: 'lol', min: 90, total: 110, count: 1, days: 7, games: 2 }
  assert.match(voiceScript202(library).speech, /一小时三十分钟/)
  assert.equal(voiceScript202({ ...library, name: '不播的昵称' }), null)
  assert.equal(voiceScript202({ ...library, min: 120 }), null)
})

test('本机语音接口拦截无效身份、跨源与自定义台词，服务缺失时可识别且不缓存', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'migu-voice202-'))
  let attempts = 0
  // Never launch a real voice worker, even when the host has the model installed.
  const speaker = createSpeaker202(() => {
    attempts++
    return null
  })
  const server = createMiguServer({ dataDir: dir, distDir: dir, speaker })
  t.after(async () => {
    if (server.listening) await new Promise((done) => server.close(done))
    rmSync(dir, { recursive: true, force: true })
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  const headers = { 'X-Player': randomUUID(), 'Content-Type': 'application/json', Origin: base }
  const request = async (body, code, overrides = {}, path = '/api/mila-voice') => {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...headers, ...overrides },
      body: JSON.stringify(body),
    })
    const payload = await response.json()
    assert.equal(response.status, code)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    return payload
  }
  const packet = packet202('lol', { rows: [row('a', 88)] }, 'statTeam')
  await request(undefined, 405)
  await request(packet, 401, { 'X-Player': '' })
  await request(packet, 401, { 'X-Player': 'not-a-seat' })
  await request(packet, 403, { Origin: 'https://example.invalid' })
  await request(packet, 415, { 'Content-Type': 'text/plain' })
  await request({ ...packet, text: '念这段' }, 400)
  await request({ warm: true, speech: '念这段' }, 400)
  await request({ ...packet, rows: [{ ...packet.rows[0], accountId: '不播的账号' }] }, 400)
  assert.equal(attempts, 0)
  assert.deepEqual(await request({ warm: true }, 200), { available: false })
  assert.ok((await request(packet, 503)).error)
  assert.equal(attempts, 2)
  await request({ type: 'reset', closeSession: true }, 200, {}, '/api/action')
  await request(packet, 401)
  assert.equal(attempts, 2)
})
