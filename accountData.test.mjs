import test from 'node:test'
import assert from 'node:assert/strict'
import {
  accountExample,
  maxBytes,
  parseAccountList,
  saveAccountPreview,
  ownedGames,
} from './src/accountData.js'
import { catalog } from './src/data.js'

test('Steam JSON matches by appid, converts minutes and omits unrelated and unmatched data', () => {
  const data = {
    response: {
      games: [
        { appid: 730, playtime_forever: 75, other: 'discard' },
        { appid: '730', playtime_forever: 15 },
        { appid: 570, playtime_forever: 0 },
        { appid: 2358720 },
        { appid: 999999999, name: 'DOTA 2', other: 'discard' },
      ],
      extra: 'discard',
    },
  }
  const preview = parseAccountList(JSON.stringify(data), 'steam', 'json')
  assert.equal(preview.unmatched, 1)
  assert.deepEqual(preview.items, [
    { id: 'cs2', hours: 1.25 },
    { id: 'dota', hours: 0 },
    { id: 'steam2358720', hours: null },
  ])
  assert.equal(preview.demo, false)
  assert.doesNotMatch(JSON.stringify(preview), /discard|999999999/)
  const consented = saveAccountPreview(preview, true)
  assert.deepEqual(consented.items, preview.items)
  assert.ok(saveAccountPreview(preview, false).items.every((i) => i.hours === null))
})

test('All catalogue Steam titles round-trip using CSV AppID, including supplementary listings', () => {
  const steam = catalog.filter((g) => g.steam)
  const input = [
    'AppID,playtime_forever',
    ...steam.map((g) => g.steam + ',123'),
    '2507950,15',
    '1203220,30',
    '252950,10',
  ].join('\r\n')
  const preview = parseAccountList(input, 'steam', 'csv')
  assert.equal(preview.unmatched, 0)
  assert.deepEqual(
    preview.items.map((x) => x.id),
    [...steam.map((g) => g.id), 'delta', 'naraka', 'rocket'],
  )
  assert.equal(preview.items[0].hours, 2.05)
})

test('WeGame user-owned list accepts BOM, quotes, commas, line breaks and optional duration', () => {
  const input =
    '\uFEFF"游戏名称",游玩小时,备注\r\n"英雄联盟",12.5,"abc,\n""def"""\r\n无畏契约,,n\r\n三角洲行动,-1,\r\n其他游戏,123,'
  const preview = parseAccountList(input, 'wegame')
  assert.equal(preview.unmatched, 1)
  assert.deepEqual(preview.items, [
    { id: 'lol', hours: 12.5 },
    { id: 'val', hours: null },
    { id: 'delta', hours: null },
  ])
  assert.doesNotMatch(JSON.stringify(preview), /abc|def|其他游戏/)
  assert.deepEqual(parseAccountList('["英雄联盟", {"name":"VALORANT","hours":0}]', 'wegame').items, [
    { id: 'lol', hours: null },
    { id: 'val', hours: 0 },
  ])
})

test('Incomplete, invalid or incompatible lists return actionable errors and no details from the file', () => {
  for (const [raw, provider, regexp] of [
    ['{"response":{}}', 'steam', /可见范围/],
    ['{"response":{"games":[]}}', 'steam', /没有游戏/],
    ['{"response":{"games":[]}}', 'wegame', /切换到 Steam/],
    ['"name",hours\r\n"英雄联盟,12', 'wegame', /引号/],
    ['游戏名称,游玩小时\n英雄联盟,15', 'steam', /没有匹配/],
    ['bad,headers\nCS2,10', 'steam', /列名/],
    ['\uFFFD', 'wegame', /UTF-8/],
    ['{"name":"hidden""invalid"}', 'wegame', /JSON 格式/],
    ['x'.repeat(maxBytes + 1), 'wegame', /4 MB/],
    ['name\n' + '无畏契约\n'.repeat(25001), 'wegame', /25,000/],
  ])
    assert.throws(() => parseAccountList(raw, provider), regexp)
})

test('Demo and imported entries keep their source, and unlinking one leaves the other intact', () => {
  const pref = {
    gameAccounts: {
      steam: saveAccountPreview(accountExample('steam'), true),
      wegame: saveAccountPreview(parseAccountList('[{"name":"英雄联盟","hours":150}]', 'wegame'), false),
    },
  }
  assert.equal(ownedGames(pref).filter((g) => g.demo).length, 5)
  delete pref.gameAccounts.steam
  assert.deepEqual(ownedGames(pref), [{ id: 'lol', hours: null, provider: 'wegame', demo: false }])
  assert.deepEqual(ownedGames({}), [])
})
