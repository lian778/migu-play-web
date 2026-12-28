import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEvents17 } from './events17.mjs'
import { finished19 } from './src/records19.js'
import { recapPacket21 } from './src/recapVoice21.js'
import { line202, voiceScript202 } from './src/voiceScript202.js'

function report(event, kills, deaths = 10, penta = false) {
  const { game, id, version } = event
  const uid = randomUUID()
  const match = { kills, deaths, penta }
  return {
    game,
    uid,
    match19: finished19(game, match, uid, Date.now()),
    inPlay: { challenge: { id, version, ...match } },
  }
}

function setup(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'migu-voice21-'))
  t.after(() => rmSync(dataDir, { recursive: true, force: true }))
  const ledger = createEvents17({ dataDir, check: (v, _code, detail) => assert.ok(v, detail) })
  const get = (game) => ledger('me').events.find((e) => e.game === game)
  const speak = (r) =>
    line202(
      recapPacket21(
        r,
        get(r.game),
        ledger('me').awards.find((a) => a.id === r.uid),
      ),
    )
  const submit = (r, who = 'me') => ledger(who, { type: 'demoMatch', match: r.uid, ...r.inPlay.challenge })
  return { get, speak, submit }
}

test('无畏契约从差一杀到确认、领奖、再破纪录，活动榜用当前个人名次', (t) => {
  const { get, speak, submit } = setup(t)
  const e = get('val')
  const near = report(e, 19)
  assert.match(speak(near).speech, /十九杀.*差一个.*五元模拟网费.*单局二十杀/)
  assert.doesNotMatch(speak(near).text, /到账|第|名次/)
  submit(near)
  assert.match(speak(near).speech, /活动榜暂列第一名/)
  submit(report(e, 22), 'other')
  assert.match(speak(near).text, /活动榜暂列第2名/)
  const win = report(e, 20)
  assert.match(speak(win).text, /20杀.*确认.*5元模拟网费/)
  assert.doesNotMatch(speak(win).text, /到账|活动榜/)
  submit(win)
  assert.match(speak(win).speech, /二十杀.*五元模拟网费已到账.*第二名/)
  const record = report(e, 23)
  assert.doesNotMatch(speak(record).text, /活动榜|到账/)
  submit(record)
  assert.match(speak(record).text, /23杀.*个人最佳.*领过.*第1名/)
  assert.match(speak(win).text, /20杀.*已到账.*第1名/)
  assert.doesNotMatch(speak(near).text, /到账/)
})

test('英雄联盟按五杀标记判定，累计 11 杀不能代替五杀，上局排名不会挂到下一局', (t) => {
  const { get, speak, submit } = setup(t)
  const e = get('lol')
  const support = report(e, 7, 3)
  assert.match(speak(support).speech, /九次助攻.*参团率百分之七十三/)
  const near = report(e, 11, 3)
  submit(near)
  assert.match(speak(near).speech, /十一杀.*五杀得一口气拿/)
  assert.doesNotMatch(speak(near).text, /达标|活动榜|到账|四杀/)
  const penta = report(e, 12, 3, true)
  assert.match(speak(penta).text, /五杀.*确认.*10元模拟网费/)
  submit(penta)
  assert.match(speak(penta).speech, /五杀.*十元模拟网费已到账.*第一名/)
  submit(support)
  assert.match(speak(support).text, /9次助攻.*领过/)
  assert.doesNotMatch(speak(support).text, /活动榜|到账/)
})

test('暂停或版本变更仅评本局，已核实的同局奖励可回听', (t) => {
  const { get, submit } = setup(t)
  const e = get('val')
  const r = report(e, 20)
  const [award] = submit(r).awards
  const read = (event, receipt) => line202(recapPacket21(r, event, receipt)).text
  for (const ev of [null, { ...e, active: false }, { ...e, version: e.version + 1 }, get('lol')]) {
    assert.match(read(ev), /20杀.*战斗评分278/)
    assert.match(read(ev, award), /5元模拟网费已到账/)
    assert.doesNotMatch(read(ev, award), /活动榜/)
  }
  for (const key of ['game', 'event', 'id'])
    assert.doesNotMatch(read(null, { ...award, [key]: 'other' }), /到账/)
  assert.doesNotMatch(read({ ...get('val'), board: false }, award), /活动榜/)
  assert.match(read({ ...e, remaining: 0 }), /奖励发完/)
  assert.doesNotMatch(read({ ...e, remaining: 0 }), /确认|到账/)
})

test('自定义 K/D 按门店截断规则，零死亡仍可播报', (t) => {
  const e = { ...setup(t).get('val'), rule: 'kd', target: 2.1, cents: 200 }
  const p = (kills, deaths) => line202(recapPacket21(report(e, kills, deaths), e, null))
  assert.match(p(5, 3).text, /K\/D 1.66.*差0.44/)
  assert.match(p(5, 3).speech, /击杀死亡比是一点六六.*差零点四四/)
  assert.match(p(3, 0).speech, /击杀死亡比是三.*两元模拟网费/)
})

test('本机语音只发白名单数值和状态，拒绝文本、错报奖励、名次和非法指标', (t) => {
  const e = setup(t).get('val')
  const r = report(e, 19)
  r.match19.role = '不外发的游戏昵称'
  const p = recapPacket21(r, e, null)
  assert.ok(![e.id, r.uid, r.match19.role].some((secret) => JSON.stringify(p).includes(secret)))
  const line = line202(p)
  const fromServer = voiceScript202(JSON.parse(JSON.stringify(p)))
  assert.equal(line.speech, fromServer.speech)
  assert.ok(line.speech.length <= 140)
  for (const patch of [
    { speech: '文字' },
    { id: 'delta' },
    { score: NaN },
    { kills: 201 },
    { penta: true },
    { deaths: -1 },
    { assists: '5' },
    { activity: [] },
  ])
    assert.equal(voiceScript202({ ...p, ...patch }), null)
  for (const patch of [
    { name: '文字' },
    { rule: 'penta' },
    { target: 1.1 },
    { status: 'paid', submitted: true },
    { rank: 1 },
    { cents: 240 },
    { status: 'changed' },
    { improved: true },
  ])
    assert.equal(voiceScript202({ ...p, activity: { ...p.activity, ...patch } }), null)
})
