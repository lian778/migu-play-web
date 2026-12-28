import { test } from 'node:test'
import assert from 'node:assert/strict'
import { levels201 } from './src/voiceEnvelope201.js'
import { lines20 } from './src/lines20.js'
import { roast20 } from './src/milaLogic20.js'
import { records19, supported19 } from './src/records19.js'

test('声波覆盖全部本地配音，包含可听的语音和自然的停顿', () => {
  assert.deepEqual(Object.keys(levels201).sort(), Object.keys(lines20).sort())
  for (const [key, wave] of Object.entries(levels201)) {
    assert.match(wave, /^[0-9a-f]{16,240}$/, key)
    assert.match(wave, /[789a-f]/, key)
    assert.match(wave, /[0-6]/, key)
  }
})

test('跟进打法对应当场表现，语音和画面共用台词', () => {
  for (const id of supported19) {
    const rows = records19(id)
    for (const row of rows) {
      const reply = roast20(id, row, rows)
      assert.ok(lines20[reply.tipKey], id)
      if (reply.tipKey !== 'tipGeneral') assert.equal(reply.tip, lines20[reply.tipKey])
    }
  }
  const pick = (id, changes) => roast20(id, { ...records19(id)[0], ...changes }).tipKey
  assert.equal(pick('val', { kills: 1, deaths: 10, extra: 35 }), 'tipTrade')
  assert.equal(pick('val', { kills: 20, deaths: 8, extra: 28 }), 'tip')
  assert.equal(pick('val', { kills: 15, deaths: 7, extra: 20 }), 'tipAim')
  assert.equal(pick('lol', { score: 40 }), 'tipMap')
  assert.equal(pick('lol', { score: 70 }), 'tipRiver')
  assert.equal(pick('delta', { score: -4 }), 'tipSave')
  assert.equal(pick('delta', { score: 8 }), 'tipLeave')
})
