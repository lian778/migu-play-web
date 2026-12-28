import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './src/data.js'
import { hours202 } from './src/hours202.js'
import { historyRows, played } from './src/recordSeed.js'

function selection(platform, days) {
  const rows = historyRows
    .filter((r) => platform === '全部' || platform === r.platform)
    .map((r) => ({ id: r.id, min: played(r, days) }))
    .filter((r) => r.min > 0)
    .sort((a, b) => b.min - a.min)
  const { id, min } = rows[0]
  return {
    id, min, days, games: rows.length,
    count: rows.filter((r) => r.min === min).length,
    total: rows.reduce((sum, r) => sum + r.min, 0),
  }
}

test('米辣跟随游戏库的时段、平台与并列排名，朗读精确到分钟', () => {
  const week = hours202(selection('全部', 7))
  assert.match(week.text, /8款.*黑神话：悟空.*3小时52分钟/)
  assert.match(week.speech, /七天.*八款.*黑神话悟空.*三小时五十二分钟/)
  assert.notEqual(week.speech, hours202(selection('Steam', 7)).speech)
  const tie = hours202(selection('WeGame', 7))
  assert.match(tie.text, /英雄联盟.*2小时33分钟.*2款并列第一/)
  assert.match(tie.speech, /英雄联盟.*两小时三十三分钟.*两款并列第一/)
  const month = hours202(selection('WeGame', 30))
  assert.match(month.speech, /三十天.*英雄联盟.*四小时二十五分钟/)
  assert.doesNotMatch(month.speech, /并列/)
  assert.match(hours202(selection('概念演示', 7)).speech, /侠盗猎车手六的演示/)
  for (const days of [7, 30]) {
    for (const platform of ['全部', 'WeGame', 'Steam', '概念演示']) {
      const { speech, tone } = hours202(selection(platform, days))
      assert.ok(speech.length >= 20 && speech.length <= 35)
      assert.ok(['tease', 'cheer', 'warm'].includes(tone))
    }
  }
})

test('时长表达区分零头、整点、时间份额和长时游玩，不朗读外部输入', () => {
  const one = { id: 'val', min: 2, total: 2, days: 7, games: 1, count: 1, name: '外部文字' }
  assert.match(hours202(one).speech, /无畏契约.*两分钟/)
  assert.doesNotMatch(hours202(one).speech, /外部文字|小时/)
  const half = { ...one, min: 120, total: 240, games: 3 }
  assert.match(hours202(half).speech, /两小时，正好.*一半/)
  assert.match(hours202({ ...half, min: 121 }).speech, /两小时一分钟，.*还多/)
  assert.match(hours202({ ...half, min: 119 }).speech, /一小时五十九分钟，差点/)
  assert.match(hours202({ ...one, min: 900, total: 900 }).speech, /歇|下个班/)
  for (const { id } of catalog) {
    const { speech } = hours202({ ...one, id })
    assert.doesNotMatch(speech, /[A-Za-z0-9]/, id)
  }
})

test('时间缺失、无效游戏或第一名与合计矛盾时不生成语音', () => {
  const input = selection('WeGame', 7)
  for (const invalid of [null, undefined, [], {}, 'val']) assert.equal(hours202(invalid), null)
  for (const changes of [
    { id: 'constructor' }, { id: '玩家昵称' }, { id: ['lol'] }, { min: 0 }, { min: NaN },
    { days: 14 }, { total: 306 }, { total: 459 }, { total: 11000 }, { total: 345.5 },
    { games: 1 }, { count: 0 }, { count: 4 }, { count: '2' },
  ]) assert.equal(hours202({ ...input, ...changes }), null)
})
