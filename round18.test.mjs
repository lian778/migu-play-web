import test from 'node:test'
import assert from 'node:assert/strict'
import {
  template18,
  shortcut18,
  round18,
  challenge18,
  matchAction18,
  intent18,
  metricFor18,
  eventAtStart18,
} from './src/round18.js'

test('局内助手仅覆盖两款游戏，组合键不会抢走输入法和其他快捷键', () => {
  assert.deepEqual(['val', 'lol', 'delta'].map(template18), [true, true, false])
  const key = { code: 'KeyG', key: '©', altKey: true }
  assert.equal(shortcut18(key), true)
  for (const flag of ['isComposing', 'ctrlKey', 'metaKey', 'shiftKey'])
    assert.ok(!shortcut18({ ...key, [flag]: true }))
  assert.ok(!shortcut18({ ...key, altKey: false }))
})
test('演示遵循店员设置，两款游戏各类规则都能从未达标走到达标', () => {
  for (const id of ['lol', 'val'])
    for (const [rule, target] of [
      ['penta', 1],
      ['kills', 1],
      ['kills', 20],
      ['kills', 100],
      ['kd', 0.1],
      ['kd', 1.57],
      ['kd', 30],
    ]) {
      const event = { rule, target, cents: 500, remaining: 12 }
      const before = round18(id, 0, event),
        after = round18(id, 3, event)
      assert.equal(challenge18(event, before).met, false)
      assert.equal(challenge18(event, after).met, true)
      assert.ok(after.kills <= 200)
      assert.equal(matchAction18(event).includes('五杀'), rule === 'penta')
      if (rule === 'penta') {
        assert.equal(after.kills - before.kills, 5)
        assert.match(challenge18({ ...event, earned: true }, after).hint, /保留首次名次/)
      }
    }
})
test('K/D 与店员结算统一向下保留两位小数，零死亡用 1 作分母', () => {
  const e = { rule: 'kd', target: 1.67, cents: 500, remaining: 2 }
  const result = challenge18(e, { kills: 5, deaths: 3 })
  assert.equal(result.status, 'K/D 1.66')
  assert.equal(result.met, false)
  assert.equal(challenge18(e, { kills: 5, deaths: 0 }).value, 5)
})
test('指令按游戏区分，无法识别的输入不会触发购买或退出', () => {
  assert.equal(intent18('试试准心', 'lol'), null)
  assert.equal(intent18('准星', 'val'), 'tool')
  assert.equal(intent18('3 分钟提醒', 'lol'), 'tool')
  assert.equal(intent18('帮我支付', 'val'), null)
  assert.equal(intent18('看看我的排名', 'val'), 'rank')
  assert.equal(intent18('收起面板', 'val'), 'close')
  assert.equal(metricFor18('显卡温度和帧率'), 'gpuTemp')
  assert.equal(metricFor18('CPU 温度'), 'cpuTemp')
  assert.equal(metricFor18('帧时间'), 'ms')
})
test('活动数据恢复后只关联开局时存在的活动，新活动不能追溯计入', () => {
  const state = { events: [{ game: 'val', start: 100, end: 200 }] }
  assert.equal(eventAtStart18({ ...state, offline: true }, 'val', 113), undefined)
  assert.equal(eventAtStart18(state, 'val', 113), state.events[0])
  assert.equal(eventAtStart18(state, 'val', 5), null)
  assert.equal(eventAtStart18(state, 'val', 200), null)
  assert.equal(eventAtStart18(state, 'lol', 140), null)
})
test('局内战绩与 KOOK 指令只打开相应页签，避免误触发入房操作', () => {
  for (const id of ['val', 'lol']) {
    assert.equal(intent18('看看我这场的战绩', id), 'stats')
    assert.equal(intent18('最近游戏数据', id), 'stats')
    assert.equal(intent18('KOOK', id), 'kook')
    assert.equal(intent18('打开组队语音', id), 'kook')
    assert.equal(intent18('下局我想查一下胜率', id), 'stats')
    assert.equal(intent18('收起语音窗口', id), 'close')
  }
})
