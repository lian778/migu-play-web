import { test } from 'node:test'
import assert from 'node:assert/strict'
import { commentary202, spokenNumber202 } from './src/commentary202.js'
import { records19, supported19, finished19 } from './src/records19.js'

test('语音把数字读成自然的中文整数和小数', () => {
  for (const [n, speech] of [
    [0, '零'],
    [7, '七'],
    [10, '十'],
    [15, '十五'],
    [20, '二十'],
    [101, '一百零一'],
    [110, '一百一十'],
    [1001, '一千零一'],
    [3205, '三千二百零五'],
    [10000, '一万'],
    [10001, '一万零一'],
    [100010, '十万零一十'],
    [10100100, '一千零一十万零一百'],
    [1e8, '一亿'],
    [-33, '负三十三'],
    [2.75, '二点七五'],
    [0.06, '零点零六'],
    [-0.3, '负零点三'],
  ])
    assert.equal(spokenNumber202(n), speech, String(n))
  for (const invalid of ['108', NaN, Infinity, -Infinity]) assert.equal(spokenNumber202(invalid), '')
})

test('15 款游戏都根据所选对局生成语音，两种话题保持独立且可重放', () => {
  assert.equal(supported19.length, 15)
  for (const id of supported19) {
    const rows = records19(id)
    for (const current of rows) {
      const roast = commentary202(id, current, rows)
      const advice = commentary202(id, current, rows, 'coach')
      assert.notEqual(roast.speech, advice.speech)
      assert.equal(advice.tone, 'coach')
      for (const message of [roast, advice]) {
        assert.match(message.text, /\d+/, id)
        assert.doesNotMatch(message.text, /NaN|Infinity|undefined|null/, id)
        assert.doesNotMatch(message.speech, /[0-9A-Za-z%.-]/, id)
        assert.match(message.tone, /^(cheer|tease|warm|coach|comfort)$/)
      }
      if (!current.won) {
        assert.doesNotMatch(roast.text, /拿下了|进了前十|前十到手|挤进前十/)
        assert.notEqual(roast.tone, 'cheer')
      }
      assert.deepEqual(
        roast,
        commentary202(
          id,
          current,
          rows.filter((r) => r !== current),
        ),
      )
    }
    assert.deepEqual(commentary202(id, null, rows), commentary202(id, rows[0], rows))
    assert.notEqual(commentary202(id, rows[0], rows).text, commentary202(id, rows[1], rows).text)
  }
})

test('选中场次和其余场次比较，百分比与百分点分别朗读，单场不虚构比较', () => {
  const rows = records19('lol').slice(0, 5)
  const top = commentary202('lol', rows[0], rows)
  assert.match(top.text, /76%.*4局.*1\.3个百分点/)
  assert.match(top.speech, /百分之七十六.*四局.*一点三个百分点/)
  assert.match(commentary202('lol', rows[1], rows).text, /75%.*持平/)
  const one = commentary202('lol', rows[0], [rows[0]])
  assert.doesNotMatch(one.text, /平均|均值|比另|高了|低了|持平/)
  const penta = finished19('lol', { kills: 14, deaths: 2, penta: true }, 'match', 0)
  assert.match(commentary202('lol', penta, rows).text, /五杀.*79%/)
  assert.doesNotMatch(commentary202('lol', { ...penta, penta: false }, rows).text, /五杀/)
})

test('同一张战绩表按玩家点选更新，退游按本局击杀与先前场次对比', () => {
  const rows = records19('val').slice(0, 5)
  const first = commentary202('val', rows[0], rows)
  assert.match(first.text, /22杀.*4局.*64分/)
  assert.match(first.speech, /二十二杀.*四局.*六十四分/)
  const next = commentary202('val', rows[1], rows)
  assert.match(next.speech, /十七杀.*低.*二十七点三分/)
  assert.equal(next.tone, 'comfort')
  assert.match(commentary202('val', rows[0], rows, 'coach').text, /26%.*换个架枪位/)
  assert.match(commentary202('val', rows[4], rows, 'coach').text, /阵亡14次.*补枪/)
  for (const kills of [17, 20, 23]) {
    const row = finished19('val', { kills, deaths: 10 }, 'fresh', 0)
    const current = commentary202('val', row, rows)
    assert.match(current.text, new RegExp(kills + '杀.*5局'))
    assert.equal(current.speech.includes('二十杀'), kills === 20)
  }
})

test('三角洲只把扣完投入的金额称为净赚，负数和回本各有说法', () => {
  const rows = records19('delta').slice(0, 5)
  assert.match(commentary202('delta', rows[0], rows).speech, /净赚一百零二万.*八十三万/)
  assert.match(commentary202('delta', rows[0], []).text, /带出130万，净赚102万/)
  assert.match(commentary202('delta', rows[1], rows).speech, /亏了三十三万/)
  assert.match(commentary202('delta', { ...rows[1], score: 0 }, rows).text, /净收益是0.*回本/)
  assert.match(commentary202('delta', { ...rows[1], score: -7.2 }, rows, 'coach').speech, /亏了七点二万/)
})

test('查询他人不会套用玩家自身身份，任意外部字符串都不会进入对白', () => {
  const marker = '不要朗读'
  for (const id of supported19) {
    const rows = records19(id).slice(0, 5)
    for (const row of rows)
      for (const kind of ['roast', 'coach']) {
        const current = { ...row, key: marker, name: marker, role: marker, mode: marker, result: marker }
        const msg = commentary202(id, current, rows, kind, true)
        assert.match(msg.text, /^这位/)
        assert.doesNotMatch(msg.speech, /你|不要朗读/)
      }
  }
  const [r] = records19('val')
  assert.equal(commentary202('toString', r, []), null)
  assert.equal(commentary202('val', null, []), null)
  assert.equal(commentary202('val', { ...r, score: marker }, []), null)
  assert.equal(commentary202('lol', { ...r, score: 101 }, []), null)
  assert.equal(commentary202('val', r, [], 'freeText'), null)
  const broken = { ...r, kills: marker, extra: marker, assists: marker }
  assert.doesNotMatch(commentary202('val', broken, []).text, /不要朗读|NaN|null|undefined/)
})
