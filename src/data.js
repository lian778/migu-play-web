import { pack9 } from './pack9.js'
import { gtaMedia } from './gtaMedia.js'
import { packA } from './packA.js'
import { packB } from './packB.js'
import { coreMedia } from './coreMedia.js'
import { features } from './features.js'
export const avatars = Array.from({ length: 12 }, (_, i) => '/players/' + i + '.svg')
const core = [
  [
    'val',
    '无畏契约',
    'VALORANT',
    '竞技射击',
    5,
    '极速模式|标准模式|竞技模式',
    '瓦|瓦罗兰|无畏|wwqy|val',
    'https://val.qq.com/',
  ],
  [
    'lol',
    '英雄联盟',
    'LEAGUE OF LEGENDS',
    'MOBA',
    5,
    '极地大乱斗|召唤师峡谷|排位赛',
    '联盟|英雄|撸|大乱斗|yxll|yxlm',
    'https://lol.qq.com/',
  ],
  [
    'delta',
    '三角洲行动',
    'DELTA FORCE',
    '战术竞技',
    3,
    '烽火地带|全面战场',
    '三角|跑图|三洲|sjz|洲',
    'https://df.qq.com/',
  ],
  ['cs2', 'CS2', 'COUNTER-STRIKE 2', '竞技射击', 5, '竞技模式|休闲模式|优先模式', '反恐|cs|反恐精英', 730],
  [
    'naraka',
    '永劫无间',
    'NARAKA: BLADEPOINT',
    '动作竞技',
    3,
    '天选之人|快速比赛',
    '劫|永劫|振刀|yjwj',
    'https://www.yjwujian.cn/',
  ],
  ['dota', 'DOTA 2', 'DOTA 2', 'MOBA', 5, '普通匹配|天梯匹配', '刀塔|dota2', 570],
  ['apex', 'Apex 英雄', 'APEX LEGENDS', '战术竞技', 3, '三人小队|排位赛', 'apex英雄|apex', 1172470],
  ['pubg', '绝地求生', 'PUBG: BATTLEGROUNDS', '战术竞技', 4, '普通比赛|竞技比赛', '吃鸡|绝地', 578080],
  [
    'rocket',
    '火箭联盟',
    'ROCKET LEAGUE',
    '体育竞速',
    3,
    '标准模式|双打',
    '火箭|飞车足球',
    'https://www.rocketleague.com/',
  ],
  [
    'gta6',
    'GTA VI · PC 移植版',
    'Grand Theft Auto VI',
    '开放世界',
    1,
    'PC 移植概念演示',
    'gta6|gta 6|gta vi|gta|侠盗猎车手6|侠盗猎车手|给他爱|pc移植版',
    gtaMedia.link,
  ],
].map(([id, name, en, tag, cap, modes, alias, link]) => ({
  id,
  name,
  en,
  tag,
  cap,
  modes: modes.split('|'),
  alias: alias.split('|'),
  link: typeof link === 'number' ? 'https://store.steampowered.com/app/' + link + '/' : link,
  steam: typeof link === 'number' ? link : null,
  art: '/art/' + id + '.jpg',
  icon: '/art/' + id + '-icon.' + (['val', 'lol'].includes(id) ? 'png' : 'jpg'),
}))
const pcConcept = {
  ...gtaMedia,
  summary:
    '故事发生在雷奥奈达州。从海岸公路到罪恶都市，浏览 Rockstar Games 的官方宣传图与预告片。这里的 PC 移植版为网吧菜单概念演示，不提供游戏下载。',
  tip: '可在本机切换示例存档、查看成就并演练启动检查。PC 版本尚未获官方确认，实际支持平台以 Rockstar Games 公告为准。',
  developer: 'Rockstar Games',
  year: null,
}
const titles = [
  ...core.map((g) => ({
    ...g,
    hero: g.art,
    shots: [g.art],
    ...(g.id === 'gta6' ? pcConcept : coreMedia[g.id]),
  })),
  ...[...packA, ...packB, ...pack9].map((g) => ({
    ...g,
    link: 'https://store.steampowered.com/app/' + g.steam + '/',
    ...(features[g.steam] || {}),
  })),
]
export const catalog = titles.map((g) =>
  g.id === 'gta6'
    ? g
    : {
        ...g,
        shots: g.shots.length >= 3 ? g.shots : [...g.shots, '/art/extra/' + (g.id.startsWith('steam') ? g.steam : g.id) + '.jpg'],
        pad: g.pad || g.id === 'pubg' || g.id === 'apex',
      },
)
export const games = Object.fromEntries(catalog.map((g) => [g.id, g]))
export const norm = (s) => s.toLowerCase().replace(/[\s:：·.!！\-™®]/g, '')
export const matchGame = (g, q) =>
  [
    g.name,
    g.en,
    g.id,
    g.tag,
    ...g.modes,
    ...g.alias,
    g.steam ? 'Steam' : g.id === 'gta6' ? 'PC 移植概念演示' : '官网',
    g.developer || '',
  ].some((k) => norm(k).includes(norm(q)))
const names = catalog
  .flatMap((g) => [g.name, g.en, g.id, ...g.alias].map((k) => [norm(k), g]))
  .sort((a, b) => b[0].length - a[0].length)
export const findGame = (q) => names.find(([k]) => k && norm(q).includes(k))?.[1]
export const scoreGame = (g, q) =>
  norm(g.name) === norm(q)
    ? 4
    : norm(g.en) === norm(q)
      ? 3
      : g.alias.some((a) => norm(a) === norm(q))
        ? 2
        : norm(g.name).startsWith(norm(q))
          ? 1
          : 0
export function allowedCaps(g, mode) {
  const max = g.id === 'rocket' && mode === '双打' ? 2 : g.cap
  const skipFour = (g.id === 'val' && mode === '竞技模式') || (g.id === 'lol' && mode === '排位赛')
  return Array.from({ length: max - 1 }, (_, i) => i + 2).filter((v) => v !== 4 || !skipFour)
}
export const defaultPrefs = {
  fav: [],
  pins: [],
  quickOrder: [],
  quickOnly: false,
  notes: {},
  recent: [],
  voice: '不限',
  hidden: false,
  showDemo: true,
  theme: 'blue',
  startup: 'home',
  playSave: { slot: 0, place: '海岸公路', progress: 42, minutes: 1092 },
  quick: false,
}
export function parse(q, preferred) {
  const name = findGame(q)?.id || null
  const people = q.replace(/双人成行|两人成行/g, '')
  const size = people.match(/([二两三四五1-5])(?:个?人|位|排|黑)/)?.[1]
  const count =
    Number(size) || { 二: 2, 两: 2, 三: 3, 四: 4, 五: 5 }[size] || (/朋友|双人|双排/.test(people) ? 2 : 1)
  const voice = /不.{0,3}(?:开麦|语音|说话)|闭麦|无麦|安静|静音|不麦|免麦/.test(q)
    ? '不开麦'
    : /开麦|语音/.test(q)
      ? '要开麦'
      : preferred
  const style = /新手|小白|我菜|带我/.test(q)
    ? '新手友好'
    : /上分|冲分|认真/.test(q)
      ? '认真上分'
      : /娱乐|休闲|放松|轻松/.test(q)
        ? '轻松娱乐'
        : null
  let act = /反应|热身|手速/.test(q)
    ? 'warm'
    : /我(的)?小队|队友齐|人齐/.test(q)
      ? 'team'
      : /外观|皮肤|游戏数据|成就|存档|启动流程|镜像|个人空间|云机|枪皮/.test(q)
        ? 'personal'
        : /发起|发布|开房|招募|创[建个]|我组局/.test(q)
          ? 'create'
          : /安装|下载/.test(q)
            ? 'install'
            : /启动|打开|单排|自己玩|独自|一个人玩|不想组队/.test(q)
              ? 'launch'
              : 'rooms'
  const single = /只.?(一局|一把)|短局|极速|就玩一局/.test(q)
  const mode = /乱斗/.test(q) ? '乱斗' : /不.{0,2}排位/.test(q) ? '休闲' : /排位/.test(q) ? '竞技' : ''
  if (
    !name &&
    !/队|局|开黑|玩|一起|排|麦|语音|小白|新手|娱乐|上分|找|匹配|朋友|来一把|推荐|带我/.test(q) &&
    act === 'rooms'
  )
    act = 'clarify'
  return { q, name, count, voice, style, act, single, mode }
}
export function fits(r, s) {
  return (
    (!s.name || s.name === r.game) &&
    r.cap - r.members.length >= s.count &&
    (!s.style || s.style === r.style) &&
    (s.voice === '不限' || r.voice === (s.voice === '要开麦')) &&
    (!s.single || /极速|一局|一把/.test(r.mode + r.title)) &&
    (!s.mode ||
      (s.mode === '竞技'
        ? /排位|竞技/.test(r.mode)
        : s.mode === '休闲'
          ? !/排位|竞技/.test(r.mode)
          : r.mode.includes(s.mode)))
  )
}
export const voiceOf = (r) => (r.voice ? '要开麦' : '不开麦')
export const getRoom = (data) => data.rooms.find((r) => r.members.some((m) => m.id === data.me.id))
