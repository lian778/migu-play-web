import { catalog, games, norm } from './data.js'

export const providers = { steam: 'Steam', wegame: 'WeGame' }
export const maxBytes = 4 * 1024 * 1024
const maxRows = 25000
const steamIds = new Map(catalog.filter((g) => g.steam).map((g) => [String(g.steam), g.id]))
// The Chinese launch page and the Steam ID may differ. These titles are in the local catalogue.
for (const [id, game] of [
  ['2507950', 'delta'],
  ['1203220', 'naraka'],
  ['252950', 'rocket'],
])
  steamIds.set(id, game)
const steamGames = new Set(steamIds.values())
const byName = new Map()
for (const g of catalog) {
  if (g.id === 'gta6') continue
  for (const value of [g.name, g.en, g.id]) byName.set(norm(value), g.id)
}
const examples = {
  steam: [
    ['steam2358720', 36.5],
    ['cs2', 22],
    ['steam1551360', 14.7],
    ['steam1426210', 11.1],
    ['steam413150', 5],
  ],
  wegame: [
    ['lol', 64.5],
    ['val', 35.4],
    ['delta', 16],
  ],
}
export function accountExample(provider) {
  return {
    items: examples[provider].map(([id, hours]) => ({ id, hours })),
    source: '示例授权',
    demo: true,
    unmatched: 0,
  }
}

export function ownedGames(pref) {
  return Object.keys(providers).flatMap((provider) => {
    const data = pref?.gameAccounts?.[provider]
    if (!Array.isArray(data?.items)) return []
    return data.items
      .filter((row) => Object.hasOwn(games, row?.id))
      .map(({ id, hours }) => ({
        id,
        hours: Number.isFinite(hours) && hours >= 0 ? hours : null,
        provider,
        demo: !!data.demo,
      }))
  })
}

// Support quoted and multiline CSV fields. Import only game data.
function fromCSV(input) {
  const rows = []
  let quoted = false,
    cell = '',
    cells = [],
    closed = false
  function finishCell() {
    if (cells.length >= 120) throw new Error('列数过多，请只保留游戏和时长列。')
    cells.push(cell.trim())
    closed = false
    cell = ''
  }
  function finishLine() {
    finishCell()
    if (cells.some(Boolean)) rows.push(cells)
    if (rows.length > maxRows + 1) throw new Error('最多导入 25,000 行。')
    cells = []
  }
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (quoted) {
      if (c === '"') {
        if (input[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else cell += c
    } else if (c === ',') finishCell()
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++
      finishLine()
    } else if (c === '"' && !cell && !closed) quoted = true
    else if (closed && !/\s/.test(c)) throw new Error('CSV 引号格式有误，请检查后再试。')
    else cell += c
  }
  if (quoted) throw new Error('CSV 引号不完整，请检查后再试。')
  finishLine()
  if (!rows.length) return []
  const fields = rows.shift().map((v) => v.toLowerCase().replace(/[\s_-]/g, ''))
  if (
    !fields.some((k) =>
      ['游戏', '游戏名', '游戏名称', 'name', 'gamename', 'appid', '游戏编号', 'steamappid', 'id'].includes(k),
    )
  ) {
    throw new Error('CSV 第一行请填写列名，可从空白模板开始。')
  }
  return rows.map((values) => Object.fromEntries(fields.map((key, i) => [key, values[i]])))
}

function cleanString(value) {
  return typeof value === 'number' || typeof value === 'string' ? String(value).trim() : ''
}
function readHours(row) {
  const minutes = cleanString(row.playtime_forever ?? row.playtimeforever ?? row.minutes ?? row['游玩分钟'])
  const hours = cleanString(
    row.hours ?? row.小时 ?? row['游玩小时'] ?? row['时长（小时）'] ?? row['游玩时长（小时）'],
  )
  const raw = minutes || hours
  if (!/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(+raw)) return null
  const h = minutes ? +raw / 60 : +raw
  if (h > 1e6) return null
  return Math.round(h * 100) / 100
}

export function parseAccountList(input, provider, format) {
  if (!Object.hasOwn(providers, provider)) throw new Error('请先选择平台。')
  if (typeof input !== 'string' || input.length > maxBytes) throw new Error('请选择 4 MB 以内的清单。')
  const txt = input.replace(/^\uFEFF/, '').trim()
  if (!txt) throw new Error('清单内容为空。')
  if (txt.includes('\uFFFD') || txt.includes('\0')) throw new Error('请将文件保存为 UTF-8 编码后重试。')
  const isCSV = format === 'csv' || (!format && !/^[\[{]/.test(txt))
  let rows, source
  if (isCSV) {
    rows = fromCSV(txt)
    source = '本地 CSV'
  } else {
    let data
    try {
      data = JSON.parse(txt)
    } catch {
      throw new Error('JSON 格式有误，请检查文件内容。')
    }
    if (data?.response && provider !== 'steam') throw new Error('这是 Steam 响应格式，请切换到 Steam。')
    rows = Array.isArray(data) ? data : (data?.response?.games ?? data?.games)
    if (!Array.isArray(rows)) {
      if (data?.response) throw new Error('没有可读取的游戏列表，请核对资料可见范围或改用 CSV。')
      throw new Error('未找到游戏数组，请使用提供的模板或包含 games 数组的 JSON。')
    }
    source = data?.response ? '本地 JSON · GetOwnedGames' : '本地 JSON'
  }
  if (!rows.length) throw new Error('清单中没有游戏记录。')
  if (rows.length > maxRows) throw new Error('最多导入 25,000 条记录。')
  const matches = new Map()
  let unmatched = 0
  for (const value of rows) {
    const row = typeof value === 'string' ? { name: value } : (value ?? {})
    const appid = cleanString(row.appid ?? row.appID ?? row.appId ?? row.steamappid ?? row['游戏编号'])
    const name = cleanString(
      row.name ?? row.gamename ?? row.gameName ?? row['游戏名称'] ?? row['游戏名'] ?? row['游戏'] ?? row.id,
    )
    const id = provider === 'steam' && appid ? steamIds.get(appid) : byName.get(norm(name))
    if (!id || (provider === 'steam' && !steamGames.has(id))) {
      unmatched++
      continue
    }
    const hours = readHours(row)
    if (!matches.has(id) || (hours ?? -1) > (matches.get(id) ?? -1)) matches.set(id, hours)
  }
  if (!matches.size) throw new Error('没有匹配到菜单中的游戏。请核对平台与游戏全名，原清单会保留。')
  const items = Array.from(matches, ([id, hours]) => ({ id, hours }))
  return { items, source, demo: false, unmatched }
}

export function saveAccountPreview(preview, includeTime) {
  return {
    items: preview.items.map(({ id, hours }) => ({ id, hours: includeTime ? hours : null })),
    source: preview.source,
    demo: preview.demo,
    unmatched: preview.unmatched,
    updatedAt: Date.now(),
  }
}
