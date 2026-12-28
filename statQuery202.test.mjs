import test from 'node:test'
import assert from 'node:assert/strict'
import { records19, summary19, supported19 } from './src/records19.js'
import { followStat202, statKind202, statScope202, statAnswer202, isStatKind202 } from './src/statQuery202.js'

test('识别口语和统计范围，不覆盖点评、服务、攻略和无法回答的时间段', () => {
  for (const [q, kind, scope] of [
    ['米辣，最近五把胜率多少？', 'statWins', 5],
    ['我这把有几个击杀', 'statKills', 'current'],
    ['一共多少击杀', 'statKills', 'all'],
    ['这两场场均击杀', 'statKillsAvg', 2],
    ['过去２０场爆头率多少', 'statHeads', 10],
    ['上一局参团率', 'statTeam', 'current'],
    ['这局净赚多少哈夫币', 'statProfit', 'current'],
    ['近十场的 K/D', 'statKD', 10],
    ['最近的 KDA 呢', 'statKDA', 'all'],
    ['本局几杀几死', 'statLine', 'current'],
    ['那近3场赢了几次？', 'statWins', 3],
  ]) {
    assert.equal(statKind202(q), kind, q)
    assert.ok(isStatKind202(kind), q)
    assert.equal(statScope202(q), scope, q)
  }
  for (const q of [
    '这把战绩怎么样',
    '帮我看看数据',
    '我的游戏时长',
    '帮我点评参团率',
    '怎么提高爆头率',
    '本店活动要多少击杀',
    '昨天胜率如何',
    '队友的胜率',
    '最近7天赢了几把',
  ])
    assert.equal(statKind202(q), null, q)
})

test('只使用实际传入的场次，中文播报和显示指标同步', () => {
  const rows = records19('lol').slice(0, 5)
  assert.equal(statAnswer202('lol', rows, 'statWins').speech, '这五场你赢了四场，胜率是百分之八十。')
  assert.equal(
    statAnswer202('lol', rows.slice(1, 3), 'statWins').speech,
    '这两场你赢了一场，胜率是百分之五十。',
  )
  assert.match(statAnswer202('lol', rows, 'statKills').text, /36个击杀/)
  assert.match(statAnswer202('lol', rows, 'statKillsAvg').speech, /七点二个击杀/)
  assert.match(statAnswer202('lol', [rows[0]], 'statTeam').speech, /百分之七十六/)
  const other = statAnswer202('lol', [rows[1]], 'statTeam', true)
  assert.match(other.text, /这位玩家的参团率是75%/)
  assert.doesNotMatch(other.speech, /你|我|[0-9%]/)
  const zero = statAnswer202('lol', [{ kills: 0, deaths: 0, assists: 0 }], 'statKDA')
  assert.match(zero.speech, /没阵亡，按一次算/)
  assert.doesNotMatch(zero.speech, /undefined|NaN|Infinity/)
})

test('各游戏各算各的，彩虹六号爆头率读取主指标，三角洲亏损与撤离状态独立', () => {
  for (const id of ['cs2', 'steam359550', 'val']) {
    const rows = records19(id).slice(0, 5)
    const [, , score, extra] = summary19(id, rows)
    const expected = id === 'steam359550' ? score : extra
    assert.ok(statAnswer202(id, rows, 'statHeads').text.includes(expected[1] + '%'))
  }
  assert.match(statAnswer202('delta', [{ score: -8.25 }], 'statProfit').speech, /净亏八点二五万/)
  assert.match(statAnswer202('delta', [{ score: 8 }, { score: -8 }], 'statProfit').speech, /回本/)
  assert.match(statAnswer202('delta', records19('delta').slice(0, 5), 'statExtract').text, /撤离率是60%/)
  assert.match(statAnswer202('pubg', records19('pubg').slice(0, 5), 'statTopTen').text, /前十率是60%/)
  for (const [id, kind] of [
    ['lol', 'statHeads'],
    ['val', 'statTeam'],
    ['rocket', 'statKills'],
    ['delta', 'statWins'],
    ['apex', 'statWins'],
    ['cs2', 'statACS'],
    ['dota', 'statProfit'],
  ])
    assert.equal(statAnswer202(id, records19(id), kind), null)
})

test('非法指标不发声，不拼接外部文字或用户信息', () => {
  for (const bad of ['__proto__', 'constructor', 'statXXX', 'statWinsAvg', 'statKillsAvgAvg', null])
    assert.equal(isStatKind202(bad), false)
  for (const bad of [
    [],
    [null],
    [{}],
    [{ kills: '9' }],
    [{ kills: 1.2 }],
    [{ kills: -2 }],
    [{ kills: Infinity }],
    Array(2),
    Array(11).fill({ kills: 1 }),
  ])
    assert.equal(statAnswer202('val', bad, 'statKills'), null)
  for (const id of supported19) {
    const rows = records19(id).map((r) => ({ ...r, role: '外部角色名', name: '别读我', mode: '账号信息' }))
    const reply = statAnswer202(id, rows, id === 'rocket' ? 'statGoals' : 'statKills')
    assert.doesNotMatch(reply.speech, /[0-9%]|外部角色名|别读我|账号信息|undefined|NaN/)
  }
})

test('只换范围时沿用刚才的指标，换话题或问建议时不沿用', () => {
  for (const s of ['那最近三把呢？', '只看这局', '那全部呢', '近 4 局']) {
    assert.equal(followStat202(s, 'statWins'), 'statWins')
    assert.equal(followStat202(s, 'gift'), null)
  }
  for (const s of ['这局怎么打', '最近三把助攻呢', '上把静音', '谢谢']) {
    assert.equal(followStat202(s, 'statWins'), null)
  }
})
