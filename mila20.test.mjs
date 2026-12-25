import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { catalog } from './src/data.js'
import { lines20 } from './src/lines20.js'
import { supported19, previousMatches19, records19, finished19 } from './src/records19.js'
import { resolve20, roast20 } from './src/milaLogic20.js'
test('文本离线识别游戏、别名及意图，不明请求走兜底', () => {
  for (const [q, id, kind] of [
    ['米辣，看看三角洲的礼包', 'delta', 'gift'],
    ['瓦，吐槽上把', 'val', 'roast'],
    ['黑神话差评', 'steam2358720', 'review'],
    ['英雄联盟怎么练', 'lol', 'coach'],
    ['无畏契约值得买吗', 'val', 'review'],
    ['CS2找搭子', 'cs2', 'squad'],
    ['谢谢啦', 'lol', 'thanks'],
    ['今晚下雨么', 'lol', 'help'],
    ['找陪玩', 'lol', 'services'],
    ['我刚这把咋样', 'lol', 'roast'],
    ['<script>', 'lol', 'help'],
  ])
    assert.deepEqual(resolve20(q, catalog, 'lol'), { id, kind }, q)
})
test('15 款游戏的战绩点评只引用所选分组', () => {
  for (const id of supported19) {
    const rows = records19(id)
    assert.equal(roast20(id, null, []), null)
    for (const r of rows) {
      const a = roast20(id, r, rows.slice(0, 5))
      assert(lines20[a.key])
      assert(!/undefined|Infinity|NaN/.test(a.fact + a.contrast))
      assert.match(roast20(id, r, [r]).contrast, /只有这一场/)
    }
  }
  assert.equal(roast20('steam2358720', {}, []), null)
  const [top, ...others] = records19('val').slice(0, 5)
  assert.match(roast20('val', top, others).contrast, /其余 4 场均值高 64 ACS/)
})
test('只有真的触发相应条件才出现五杀和二十杀台词', () => {
  for (const penta of [true, false]) {
    const r = finished19('lol', { kills: 12, deaths: 2, penta }, 'r', 1)
    assert.equal(roast20('lol', r).key === 'lol', penta)
  }
  for (const kills of [17, 20, 23]) {
    const r = finished19('val', { kills, deaths: 10 }, 'r', 1)
    assert.equal(roast20('val', r).key === 'val', kills === 20)
  }
})
test('赛后复盘仅取结束前同游戏的五场，不混入后来场次', () => {
  const sample = (uid, t, game = 'val') => ({ endedAt: t, uid, game, demo: true, match19: { key: uid } })
  const target = sample('target', 2)
  const list = previousMatches19(target, [
    sample('after', 3),
    target,
    sample('before', 1),
    sample('other', 1, 'cs2'),
  ])
  assert.equal(list.length, 5)
  assert.equal(list[0].key, 'before')
  assert(!list.some((r) => ['after', 'target', 'other'].includes(r.key)))
})
test('合成台词和 MP3 一一对应，四格立绘可用', () => {
  const root = 'public/art/mila20/'
  const keys = Object.keys(lines20)
  assert.deepEqual(
    readdirSync(root + 'voice')
      .filter((s) => s.endsWith('.mp3'))
      .sort(),
    keys.map((k) => k + '.mp3').sort(),
  )
  for (const key of keys) assert(readFileSync(root + 'voice/' + key + '.mp3').length > 12000)
  assert.equal(readFileSync(root + 'mila.webp').toString('ascii', 8, 12), 'WEBP')
})
