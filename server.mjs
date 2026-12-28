import { createFeedStats203 } from './feedStats203.mjs'
import { createSpeaker202 } from './voice202.mjs'
import { readDota19 } from './dota19.mjs'
import { readMonitor13 } from './monitor13.mjs'
import { createBilling17 } from './billing17.mjs'
import { createPass17 } from './pass17.mjs'
import { createEvents17 } from './events17.mjs'
import { readSteam17 } from './steam17.mjs'
import { createPool } from './pool.mjs'
import { createPilot15 } from './pilot15.mjs'
import { market } from './commerce.mjs'
import { readMachine, readSeatResults } from './machine12.mjs'
import { readPublicFeed } from './publicFeeds12.mjs'
import { readDevices } from './devices.mjs'
/**
 * 咪咕开玩本地演示服务。仅启动于回环地址，可读取公开公告和天梯，不登录任何游戏账号。
 * 浏览器保管随机会话凭据。公开的玩家 id 不用于鉴权。
 */
import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { createReadStream, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
import { homedir } from 'node:os'
export const localDataDir17 =
  process.env.MIGU_DATA_DIR ||
  (process.platform === 'darwin' && Number(process.env.PORT || 4199) === 4199
    ? join(homedir(), 'Library', 'Application Support', 'migu-play-web', 'v20.3', '.data')
    : join(ROOT, '.data'))
import { catalog, games, allowedCaps } from './src/data.js'
const CAPS = new Map(catalog.filter((g) => g.cap > 1).map((g) => [g.id, g.cap]))
const NAMES = ['青柠', '小满', '星野', '半夏', '阿澈', '流云', '麦芽', '杨桃', '桃乐', '小葵', '苏打', '蓝莓']
const BOT_NAMES = [
  '落日',
  '可乐',
  '桃子',
  '小北',
  '阿布',
  '小雨',
  '柚子',
  '银河',
  '松果',
  '白茶',
  '海盐',
  '冰川',
  '春卷',
  '夏木',
  '茶冻',
]
const MAX_IDLE = 30 * 60 * 1000
// Room presence expires independently from saved preferences and game data.
const ONLINE_WINDOW = 45000
const APPLICATION_TTL = 120000
const MAX_BODY = 16 * 1024
const publicId = (prefix) => prefix + '-' + randomBytes(10).toString('hex')
const keyOf = (uuid) => createHash('sha256').update(uuid.toLowerCase()).digest('hex')

function seed(now) {
  const templates = [
    ['val', '下班局，打完一把就散', '极速模式', false, '轻松娱乐', 4],
    ['lol', '来两位，一起打大乱斗', '极地大乱斗', true, '轻松娱乐', 3],
    ['delta', '缺一位，一起跑图', '烽火地带', true, '新手友好', 2],
    ['cs2', '今晚认真冲个分', '竞技模式', true, '认真上分', 3],
    ['naraka', '三排练配合，新手也欢迎', '天选之人', false, '新手友好', 2],
  ]
  let next = 0
  const rooms = templates.map(([game, title, mode, voice, style, n], i) => {
    const id = 'demo-' + game
    const members = Array.from({ length: n }, (_, j) => ({
      id: id + '-' + j,
      name: BOT_NAMES[next++],
      avatar: 1 + ((next - 1) % 11),
      ready: true,
    }))
    return {
      id,
      game,
      title,
      mode,
      voice,
      style,
      cap: CAPS.get(game),
      demo: true,
      hostId: members[0].id,
      members,
      createdAt: now - (i + 1) * 60000,
      messages: [],
    }
  })
  return { version: 1, serial: 0, players: {}, rooms, requests: [] }
}

class UserError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
function check(condition, status, message) {
  if (!condition) throw new UserError(status, message)
}
function clean(value, label, max) {
  check(typeof value === 'string', 400, '请填写' + label)
  const text = value
    .normalize('NFC')
    .replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069\ufeff]/gu, ' ')
    .trim()
  check(text && [...text].length <= max, 400, label + '请填写 1 到 ' + max + ' 个字')
  return text
}
function playerView({ id, name, avatar }) {
  return { id, name, avatar }
}
function findPlayer(data, id) {
  return Object.values(data.players).find((p) => p.id === id)
}
function currentRoom(data, id) {
  return data.rooms.find((r) => r.members.some((m) => m.id === id))
}
function register(data, key, now) {
  const taken = new Set(Object.values(data.players).map((p) => p.name))
  let serial, name
  do {
    serial = data.serial++
    name =
      NAMES[serial % NAMES.length] +
      (serial < NAMES.length ? '' : String(Math.floor(serial / NAMES.length) + 1))
  } while (taken.has(name))
  return (data.players[key] = { id: publicId('p'), name, avatar: serial % NAMES.length, lastSeen: now })
}
function notify(data, id, text) {
  const p = findPlayer(data, id)
  if (p) p.notice = text
}
function message(room, player, text, now, system = false) {
  // 仅允许消息发出时已在队的成员读取，重新入队不补发离开期间的消息。
  room.messages.push({
    id: publicId('m'),
    name: system ? '小队助手' : player.name,
    playerId: system ? 'system' : player.id,
    text,
    time: now,
    system,
    author: player.id,
    audience: room.members.map((m) => m.id),
  })
  if (room.messages.length > 100) room.messages.shift()
}
function withdraw(data, id) {
  data.requests = data.requests.filter((q) => q.playerId !== id)
}
function clearRequests(data, room, reason) {
  data.requests = data.requests.filter((q) => {
    if (q.roomId !== room.id) return true
    notify(data, q.playerId, '「' + room.title + '」' + reason)
    return false
  })
}
function admit(data, room, p, now) {
  check(!currentRoom(data, p.id), 409, '这位玩家已经在小队里了')
  check(room.members.length < room.cap, 409, '队伍已满，请选其他小队')
  withdraw(data, p.id)
  room.members.push({ ...playerView(p), ready: false })
  message(room, p, p.name + ' 加入了小队', now, true)
  if (room.members.length === room.cap) clearRequests(data, room, '已满员，申请已结束')
}
function dismiss(data, room) {
  clearRequests(data, room, '已解散，申请已结束')
  for (const m of room.members)
    if (m.id !== room.hostId) notify(data, m.id, '队长已解散「' + room.title + '」')
  data.rooms = data.rooms.filter((r) => r.id !== room.id)
}
function leave(data, room, p, now) {
  room.members = room.members.filter((m) => m.id !== p.id)
  if (!room.members.length) return dismiss(data, room)
  for (const m of room.messages) m.audience = m.audience.filter((id) => id !== p.id)
  if (room.demo && room.members.every((m) => m.id.startsWith('demo-'))) {
    room.messages = []
    return
  }
  message(room, p, p.name + ' 离开了小队', now, true)
  if (room.hostId === p.id) {
    const next = room.members[0]
    room.hostId = next.id
    message(room, next, next.name + ' 成为新队长', now, true)
    notify(data, next.id, '队长已离开，你已接任队长')
  }
}
function forget(data, key, now) {
  const p = data.players[key],
    room = currentRoom(data, p.id)
  if (room) leave(data, room, p, now)
  withdraw(data, p.id)
  for (const r of data.rooms) {
    r.messages = r.messages.filter((m) => m.author !== p.id)
    for (const m of r.messages) m.audience = m.audience.filter((id) => id !== p.id)
  }
  delete data.players[key]
}

function perform(data, key, a, now) {
  const p = data.players[key],
    room = currentRoom(data, p.id)
  switch (a.type) {
    case 'challenge12': {
      check(typeof a.game === 'string' && Object.hasOwn(games, a.game), 400, '请选择游戏')
      if (a.withdraw) {
        if (p.results12) delete p.results12[a.game]
        break
      }
      check(
        Array.isArray(a.samples) &&
          a.samples.length === 3 &&
          a.samples.every((v) => Number.isInteger(v) && v >= 1 && v <= 60000),
        400,
        '请完整完成三轮反应挑战',
      )
      const average = Math.round(a.samples.reduce((n, v) => n + v, 0) / 3)
      const fastest = Math.min(...a.samples)
      const spread = Math.max(...a.samples) - fastest
      p.results12 ||= {}
      const best = p.results12[a.game]
      p.results12[a.game] = {
        average: Math.min(average, best?.average ?? Infinity),
        fastest: Math.min(fastest, best?.fastest ?? Infinity),
        spread: Math.min(spread, best?.spread ?? Infinity),
      }
      break
    }
    case 'profile': {
      const name = clean(a.name, '昵称', 12)
      check(Number.isInteger(a.avatar) && a.avatar >= 0 && a.avatar < 12, 400, '请选择可用头像')
      Object.assign(p, { name, avatar: a.avatar })
      if (room)
        Object.assign(
          room.members.find((m) => m.id === p.id),
          playerView(p),
        )
      break
    }
    case 'create': {
      check(!room, 409, '请先退出当前小队')
      check(CAPS.has(a.game), 400, '请选择支持的游戏')
      check(
        Number.isInteger(a.cap) && a.cap >= 2 && allowedCaps(games[a.game], a.mode).includes(a.cap),
        400,
        '小队人数超出该游戏支持的范围',
      )
      check(typeof a.voice === 'boolean', 400, '请指定开麦要求')
      const newRoom = {
        id: publicId('r'),
        game: a.game,
        title: clean(a.title, '队名', 30),
        mode: clean(a.mode, '模式', 20),
        voice: a.voice,
        style: clean(a.style, '风格', 20),
        cap: a.cap,
        demo: false,
        hostId: p.id,
        members: [{ ...playerView(p), ready: false }],
        createdAt: now,
        messages: [],
      }
      withdraw(data, p.id)
      data.rooms.unshift(newRoom)
      message(newRoom, p, p.name + ' 创建了小队', now, true)
      break
    }
    case 'apply': {
      check(!room, 409, '请先退出当前小队')
      const target = data.rooms.find((r) => r.id === a.roomId)
      check(target, 404, '这支小队已解散')
      check(target.members.length < target.cap, 409, '队伍已满，请选其他小队')
      if (target.demo) {
        admit(data, target, p, now)
      } else if (!data.requests.some((q) => q.playerId === p.id && q.roomId === target.id)) {
        data.requests.push({ id: publicId('q'), roomId: target.id, playerId: p.id, createdAt: now })
      }
      break
    }
    case 'cancel': {
      check(
        data.requests.some((q) => q.playerId === p.id && q.roomId === a.roomId),
        409,
        '这条申请已经处理',
      )
      data.requests = data.requests.filter((q) => q.playerId !== p.id || q.roomId !== a.roomId)
      break
    }
    case 'accept':
    case 'reject': {
      check(room && room.hostId === p.id, 403, '只有队长可以处理申请')
      const q = data.requests.find((q) => q.id === a.requestId && q.roomId === room.id)
      check(q, 409, '申请已撤回或处理')
      const applicant = findPlayer(data, q.playerId)
      check(
        applicant && now - applicant.lastSeen < ONLINE_WINDOW && now - q.createdAt < APPLICATION_TTL,
        409,
        '玩家已离线或申请过期',
      )
      if (a.type === 'accept') {
        admit(data, room, applicant, now)
        notify(data, applicant.id, '已加入「' + room.title + '」')
      } else {
        data.requests = data.requests.filter((item) => item.id !== q.id)
        notify(data, applicant.id, '「' + room.title + '」的队长未接受申请')
      }
      break
    }
    case 'ready': {
      check(room, 409, '请先加入小队')
      check(typeof a.ready === 'boolean', 400, '准备状态无效')
      room.members.find((m) => m.id === p.id).ready = a.ready
      break
    }
    case 'chat': {
      check(room, 409, '请先加入小队')
      message(room, p, clean(a.text, '消息', 300), now)
      break
    }
    case 'leave': {
      check(room, 409, '你不在小队中')
      leave(data, room, p, now)
      break
    }
    case 'disband': {
      check(room && room.hostId === p.id && !room.demo, 403, '只有队长可以解散小队')
      dismiss(data, room)
      break
    }
    case 'reset': {
      forget(data, key, now)
      register(data, key, now)
      break
    }
    default:
      throw new UserError(400, '不支持此操作')
  }
}

function snapshot(data, key) {
  const p = data.players[key],
    room = currentRoom(data, p.id)
  // 私有会话键、候选名单和他队聊天均不得进入大厅响应。
  const rooms = data.rooms.map(({ messages, ...view }) => view)
  const pending = data.requests.filter((q) => q.playerId === p.id).map((q) => q.roomId)
  const requests =
    room?.hostId !== p.id
      ? []
      : data.requests
          .filter((q) => q.roomId === room.id)
          .map(({ id, roomId, playerId, createdAt }) => ({
            id,
            roomId,
            player: playerView(findPlayer(data, playerId)),
            createdAt,
          }))
  const messages = room
    ? room.messages.filter((m) => m.audience.includes(p.id)).map(({ author, audience, ...view }) => view)
    : []
  const leaderboard12 = Object.values(data.players)
    .filter((x) => Object.keys(x.results12 || {}).length)
    .map((x) => ({ ...playerView(x), results: x.results12 }))
  return {
    ...(leaderboard12.length ? { leaderboard12 } : {}),
    me: playerView(p),
    rooms,
    requests,
    pending,
    messages,
    ...(p.notice ? { notice: p.notice } : {}),
  }
}

function localStore(dir, clock) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, 'rooms.json')
  let data
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
    if (data.version !== 1 || !data.players || !Array.isArray(data.rooms) || !Array.isArray(data.requests)) {
      throw new Error('本地数据版本不兼容，已保留原文件')
    }
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
    data = seed(clock())
  }
  let lastSave = clock()
  function save(next, now) {
    const temp = file + '.' + process.pid + '.tmp'
    try {
      writeFileSync(temp, JSON.stringify(next), { mode: 0o600, flag: 'wx' })
      renameSync(temp, file)
    } catch (e) {
      rmSync(temp, { force: true })
      throw e
    }
    lastSave = now
    data = next
  }
  function expire(now, activeKey) {
    const stale = Object.keys(data.players).filter((k) => now - data.players[k].lastSeen >= MAX_IDLE)
    const absent = Object.entries(data.players).filter(
      ([key, p]) => key !== activeKey && now - p.lastSeen >= ONLINE_WINDOW && currentRoom(data, p.id),
    )
    const expired = new Set(
      data.requests
        .filter((q) => {
          const applicant = findPlayer(data, q.playerId)
          return (
            !applicant || now - applicant.lastSeen >= ONLINE_WINDOW || now - q.createdAt >= APPLICATION_TTL
          )
        })
        .map((q) => q.id),
    )
    if (!stale.length && !absent.length && !expired.size) return
    const next = structuredClone(data)
    next.requests = next.requests.filter((q) => {
      if (!expired.has(q.id)) return true
      notify(next, q.playerId, '申请已过期，可重新申请入队')
      return false
    })
    for (const [id] of absent) {
      const p = next.players[id],
        room = currentRoom(next, p.id)
      if (room) leave(next, room, p, now)
      notify(next, p.id, '离线超过 45 秒，已退出临时小队')
    }
    for (const key of stale) forget(next, key, now)
    save(next, now)
  }
  return {
    cleanup: () => expire(clock()),
    end(key) {
      if (!data.players[key]) return
      const next = structuredClone(data)
      const now = clock()
      forget(next, key, now)
      save(next, now)
    },
    // 读完完整请求后同步串行提交，无异步等待穿插检查和写入。仅供一个本地进程使用。
    run(key, action) {
      const now = clock()
      expire(now, key)
      const current = data.players[key]
      if (!action && current && !current.notice && now - lastSave < 60000) {
        current.lastSeen = now
        return snapshot(data, key)
      }
      const next = structuredClone(data)
      if (!current) register(next, key, now)
      next.players[key].lastSeen = now
      if (action) perform(next, key, action, now)
      const result = snapshot(next, key)
      delete next.players[key].notice
      save(next, now)
      return result
    },
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
}

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(payload))
}
async function parseAction(req, limit = MAX_BODY) {
  const mime = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  check(mime === 'application/json', 415, '请使用 JSON 提交操作')
  check(!req.headers['content-length'] || Number(req.headers['content-length']) <= limit, 413, '请求内容太长')
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= limit, 413, '请求内容太长')
    chunks.push(chunk)
  }
  let action
  try {
    action = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new UserError(400, '操作格式错误')
  }
  check(action && typeof action === 'object' && !Array.isArray(action), 400, '操作格式错误')
  return action
}
async function serveStatic(req, res, pathname, dist) {
  check(req.method === 'GET' || req.method === 'HEAD', 405, '访问方式不支持')
  let path
  try {
    path = decodeURIComponent(pathname)
  } catch {
    throw new UserError(400, '网址格式错误')
  }
  check(
    !path.includes('\\') && !path.includes('\0') && !path.split('/').some((p) => p.startsWith('.')),
    404,
    '页面不存在',
  )
  if (!extname(path)) path = '/index.html'
  const type = MIME[extname(path).toLowerCase()]
  check(type, 404, '资源不存在')
  try {
    const base = await realpath(dist)
    const target = await realpath(join(base, path))
    check(target.startsWith(base + sep), 404, '资源不存在')
    const info = await stat(target)
    check(info.isFile(), 404, '资源不存在')
    if (type.startsWith('video/')) {
      res.setHeader('Accept-Ranges', 'bytes')
      const range = req.headers.range
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range)
        const start = m && (m[1] ? Number(m[1]) : Math.max(0, info.size - Number(m[2])))
        const end = m && m[2] && m[1] ? Math.min(info.size - 1, Number(m[2])) : info.size - 1
        if (!m || start >= info.size || start > end) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + info.size })
          res.end()
          return
        }
        res.writeHead(206, {
          'Content-Type': type,
          'Content-Length': end - start + 1,
          'Content-Range': 'bytes ' + start + '-' + end + '/' + info.size,
        })
        if (req.method === 'HEAD') res.end()
        else
          createReadStream(target, { start, end })
            .on('error', () => res.destroy())
            .pipe(res)
        return
      }
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Cache-Control': 'no-cache' })
    if (req.method === 'HEAD') res.end()
    else
      createReadStream(target)
        .on('error', () => res.destroy())
        .pipe(res)
  } catch (e) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'ELOOP'].includes(e.code))
      throw new UserError(404, '页面或资源不存在')
    throw e
  }
}

export function createMiguServer({
  dataDir = localDataDir17,
  speaker = createSpeaker202(),
  distDir = join(ROOT, 'dist'),
  clock = Date.now,
  staffKey = randomBytes(18).toString('hex'),
} = {}) {
  const pilot15 = createPilot15({ dataDir, clock, check })
  const store = localStore(dataDir, clock)
  const billing17 = createBilling17({ dataDir, clock, check, keyOf })
  const pass17 = createPass17({ dataDir, check })
  const events17 = createEvents17({ dataDir, clock, check })
  const pool = createPool(dataDir)
  const operate = market(dataDir, clock, check)
  const feed = createFeedStats203(check)
  // This is a one-way session close. The marker cannot authenticate a player.
  const ended = new Map()
  const cleanupSeat = [
    (key) => speaker.clear(key),
    (key) => feed.clear(key),
    (key) => billing17.leave(key),
    (key) => pool(key, { type: 'release' }),
    (key) => store.end(key),
    (key) => pilot15(key, { type: 'logout' }, false),
    (key) => operate(key, { type: 'leave15' }, false),
  ]
  function endSession(key) {
    // Retire the session first. A failed downstream cleanup must not keep the
    // other reservations alive or let a delayed request rejoin the old team.
    const state = ended.get(key) || { at: Date.now(), pending: new Set(cleanupSeat) }
    ended.set(key, state)
    for (const task of state.pending) {
      try {
        task(key)
        state.pending.delete(task)
      } catch {
        /* retry just this task on the next close request or timer */
      }
    }
    return state.pending.size === 0
  }
  const server = createServer({ requestTimeout: 10000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Frame-Options', 'SAMEORIGIN')
    try {
      const host = req.headers.host
      check(/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(host), 403, '只允许本机访问')
      const base = 'http://' + host
      const url = new URL(req.url, base)
      check(url.origin === base.toLowerCase(), 403, '请使用本机地址')
      if (!url.pathname.startsWith('/api/')) {
        // Shared media is served directly to keep one physical copy in the portable build.
        const media =
          /^\/(?:art\/|hosts\/|players\/|mark\.svg$|sizing\.html$|cost\.html$|business\.html$|value\.html$)/.test(
            url.pathname,
          )
        return await serveStatic(req, res, url.pathname, media ? join(ROOT, 'public') : distDir)
      }
      check(!req.headers.origin || req.headers.origin === url.origin, 403, '只允许同源应用访问')
      if (url.pathname === '/api/seat-end') {
        check(req.method === 'POST', 405, '访问方式不支持')
        const { marker } = await parseAction(req)
        check(typeof marker === 'string' && /^[a-f0-9]{64}$/.test(marker), 400, '缺少下机标识')
        check(endSession(marker), 503, '机位清理未完成，将自动重试')
        return json(res, 200, { ok: true })
      }
      const pilotRoute = url.pathname === '/api/pilot15'
      const sales = url.pathname === '/api/market',
        devices = url.pathname === '/api/devices'
      const sharing = url.pathname === '/api/pool'
      const account = url.pathname === '/api/billing17',
        pass = url.pathname === '/api/pass17',
        events = url.pathname === '/api/events17'
      const common = sales || pilotRoute || account || pass || events
      const voice = url.pathname === '/api/mila-voice'
      const tracking = url.pathname === '/api/feed203'
      const isAction =
        tracking ||
        voice ||
        sharing ||
        url.pathname === '/api/dota19' ||
        url.pathname === '/api/action' ||
        devices ||
        (common && req.method === 'POST')
      const detail = ['/api/monitor13', '/api/seat-config', '/api/public-game', '/api/steam17'].includes(
        url.pathname,
      )
      check(isAction || common || detail || url.pathname === '/api/state', 404, '没有这个接口')
      check(req.method === (isAction ? 'POST' : 'GET'), 405, '访问方式不支持')
      const token = req.headers['x-player']
      check(
        typeof token === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token),
        401,
        '请刷新页面，重新获取游客身份',
      )
      const action = isAction ? await parseAction(req, account ? 650000 : MAX_BODY) : null
      if (url.pathname === '/api/action' && action?.type === 'reset' && action.closeSession === true) {
        check(endSession(keyOf(token)), 503, '机位清理未完成，将自动重试')
        return json(res, 200, { ok: true })
      }
      if (account && billing17.resume(keyOf(token), action)) return json(res, 200, { next: action.next })
      check(!ended.has(keyOf(token)) && !billing17.closed(keyOf(token)), 401, '本次上机已结束，请重新进入')
      if (voice) return speaker.respond(res, keyOf(token), action)
      const ops = url.searchParams.get('view') === 'ops'
      if (ops || (sharing && action?.type === 'reclaim')) {
        check(!!staffKey && req.headers['x-migu-staff'] === staffKey, 403, '请从本机店员入口进入')
      }
      if (tracking) {
        check(!ops, 403, '仅玩家端记录发现互动')
        feed.track(keyOf(token), action)
        return json(res, 200, { ok: true })
      }
      if (url.pathname === '/api/dota19') return json(res, 200, await readDota19(action.accountId))
      if (account) {
        const result = billing17.request(keyOf(token), action)
        if (result.next) endSession(keyOf(token))
        return json(res, 200, result)
      }
      if (pass) return json(res, 200, pass17(action, ops))
      if (events) return json(res, 200, events17(ops ? null : billing17.member(keyOf(token)), action, ops))
      if (pilotRoute) {
        check(action?.type !== 'pass', 409, '请在门店包月中管理权益')
        check(!action?.store || action.store === 'migu 体验店', 403, '只支持本店操作')
        return json(res, 200, pilot15(keyOf(token), action, ops))
      }
      if (detail) {
        if (url.pathname === '/api/monitor13') return json(res, 200, await readMonitor13())
        const id = url.searchParams.get('game')
        check(Object.hasOwn(games, id), 404, '没有此游戏')
        if (url.pathname === '/api/steam17') {
          check(!!games[id].steam, 404, '该游戏未关联 Steam')
          return json(res, 200, await readSteam17(games[id]))
        }
        if (url.pathname === '/api/public-game')
          return json(res, 200, await readPublicFeed(games[id], url.searchParams.get('region')))
        const machine = await readMachine()
        const records = await readSeatResults(dataDir, id, machine)
        return json(res, 200, { machine, records })
      }
      if (sharing) {
        try {
          return json(res, 200, pool(keyOf(token), action))
        } catch (e) {
          if (e.code) throw e
          throw new UserError(400, e.message)
        }
      }
      if (devices) {
        check(action?.type === 'inspect', 400, '请主动发起设备检测')
        return json(res, 200, await readDevices())
      }
      if (sales) {
        check(
          !(action?.type === 'start' && ['pass', 'revive'].includes(action.kind)),
          409,
          '特权自动生效，活动请从对应游戏参与',
        )
        const report = operate(keyOf(token), action, ops)
        return json(res, 200, ops ? { ...report, feedStats203: feed.rows() } : report)
      }
      if (action?.type === 'reset') pool(keyOf(token), { type: 'release' })
      json(res, 200, store.run(keyOf(token), action))
    } catch (e) {
      if (!req.complete) req.resume()
      if (e instanceof UserError) json(res, e.status, { error: e.message })
      else {
        console.error('本地服务操作失败', e.code ?? e.name)
        json(res, 500, { error: '暂时无法保存或读取本机数据，请检查磁盘或稍后重试' })
      }
    }
  })
  const cleanTimer = setInterval(() => {
    try {
      for (const [key, state] of ended) {
        if (state.pending.size) endSession(key)
        else if (Date.now() - state.at > 86400000) ended.delete(key)
      }
      store.cleanup()
    } catch (e) {
      console.error('清理过期会话失败', e.code ?? e.name)
    }
  }, 60000)
  cleanTimer.unref()
  server.once('close', () => { clearInterval(cleanTimer); speaker.close() })
  // Only a local operator with filesystem access receives this per-process entry.
  server.writeStaffEntry = () => {
    const file = join(dataDir, '店员入口.html')
    const link = 'http://127.0.0.1:' + server.address().port + '/#ops/'
    writeFileSync(
      file,
      '<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>migu 店员入口</title><a href="' +
        link +
        staffKey +
        '">打开本机店员工作台</a><script>location.replace(' +
        JSON.stringify(link + staffKey) +
        ')</script>',
      { mode: 0o600 },
    )
    console.log('本机专用店员入口  ' + file)
  }
  return server
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4199)
  const server = createMiguServer()
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE' ? '端口 ' + port + ' 正在使用，请检查已有实例或指定另一个 PORT。' : e.message,
    )
    process.exitCode = 1
  })
  server.listen(port, '127.0.0.1', () => {
    server.writeStaffEntry()
    console.log('migu  http://127.0.0.1:' + server.address().port + '/')
  })
}
