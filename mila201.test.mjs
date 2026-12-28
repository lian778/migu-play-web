import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './src/data.js'
import { resolve20 } from './src/milaLogic20.js'

function check(input, id, kind, topic, game = 'pubg') {
  assert.deepEqual(resolve20(input, catalog, game, topic), { id, kind }, input)
}

test('换游戏只延续话题，明确请求优先，不重复静音或赠礼动作', () => {
  for (const g of catalog) check('那' + g.name + '呢？', g.id, 'review', 'review')
  check('换成LOL', 'lol', 'roast', 'roast')
  check('米辣，那三角洲呢', 'delta', 'gift', 'sent')
  check('给我换成瓦吧', 'val', 'coach', 'coach')
  check('换成 LOL', 'lol', 'time', 'library')
  check('瓦的呢', 'val', 'play', 'play')
  check('那瓦的准星呢', 'val', 'guide', 'review')
  check('换成 CS2，看看差评', 'cs2', 'review', 'gift')
  check('三角洲', 'delta', 'hi', 'mute')
  check('三角洲', 'delta', 'hi', 'help')
  check('三角洲会下雨吗', 'delta', 'help', 'gift')
})

test('本地问答区分领取记录、赠礼、静音和服务', () => {
  for (const q of ['米辣不要说了', '静音', '别念了！', '请关闭语音播报']) check(q, 'pubg', 'mute')
  for (const q of ['我的礼包', '领过的在哪', '上次领到的礼包怎么用', '看下领取记录'])
    check(q, 'pubg', 'wallet')
  check('礼包在哪领', 'pubg', 'gift')
  check('怎么看我的游戏时长', 'pubg', 'time')
  check('瓦我玩了几个小时', 'val', 'time')
  check('英雄联盟怎么上分', 'lol', 'coach')
  check('这局怎么打', 'pubg', 'coach')
  check('全英雄网吧特权', 'pubg', 'pass')
  check('瓦的网吧特权', 'val', 'pass')
  check('三角洲改枪码', 'delta', 'guide')
  check('无畏契约准心', 'val', 'guide')
  check('找瓦陪玩', 'val', 'play')
  check('找陪玩', 'pubg', 'services')
  check('LOL租号', 'lol', 'rent')
  check('CS2加速器', 'cs2', 'boost')
  check('上把赛后报告', 'pubg', 'report')
  check('Steam CS2 差评', 'cs2', 'review')
  check('上把三角洲战绩分析', 'delta', 'roast')
})

test('避免将普通词、英文子串和否定句误判为游戏名或操作', () => {
  for (const q of ['show', 'value', '千瓦', '别帮我领礼包', '不要静音', '不要停止播报']) {
    check(q, 'pubg', 'help', 'gift')
  }
  check('瓦尔海姆差评', 'steam892970', 'review')
  check('火箭联盟好玩吗', 'rocket', 'review')
  check('GTA 5 差评', 'steam3240220', 'review')
})
