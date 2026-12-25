import { games } from './data.js'
import { seatPrefs } from './seatPrefs.js'
const isGame = (id) => typeof id === 'string' && Object.hasOwn(games, id)
const ids = (list) => Array.from(new Set(Array.isArray(list) ? list.filter(isGame) : []))
const one = (a, list, d) => (list.includes(a) ? a : d)
export const canBoost17 = (id) =>
  ['cs2', 'apex', 'pubg', 'dota', 'val', 'delta', 'lol', 'naraka'].includes(id)
export const shooter17 = (g) =>
  ['val', 'cs2', 'apex', 'delta', 'pubg'].includes(g.id) || /射击|FPS/.test(g.tag)
const mapGames = (v, fn) =>
  Object.fromEntries(
    Object.entries(v || {})
      .filter(([k]) => isGame(k))
      .map(([k, x]) => [k, fn(x, k)])
      .filter(([, x]) => x != null),
  )
const positive = (n, max) => (Number.isFinite(n) && n > 0 && n <= max ? n : null)
export const slots17 = [
  { slot: 0, place: '海岸公路', progress: 42, minutes: 1092 },
  { slot: 1, place: '夜游城区', progress: 36, minutes: 996 },
  { slot: 2, place: '公路旅行', progress: 28, minutes: 918 },
]
const save = (v) => {
  if (!Number.isInteger(v?.slot)) return
  const known = slots17[v.slot]
  return known && Object.entries(known).every(([k, x]) => v[k] === x) ? known : undefined
}
function desktop(d) {
  if (
    !Array.isArray(d?.icons) ||
    d.icons.length > 50 ||
    typeof d.custom !== 'string' ||
    d.custom.length > 250000 ||
    (d.custom && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(d.custom))
  )
    return
  const icons = d.icons
    .filter((x) => x && isGame(x.id) && Number.isInteger(x.slot) && x.slot >= 0 && x.slot < 50)
    .map(({ id, slot }) => ({ id, slot }))
  if (
    icons.length !== d.icons.length ||
    new Set(icons.map((i) => i.id)).size !== icons.length ||
    new Set(icons.map((i) => i.slot)).size !== icons.length
  )
    return
  return {
    icons,
    wallpaper:
      d.wallpaper === 'custom' && !d.custom
        ? 'aurora'
        : one(d.wallpaper, ['aurora', 'peaks', 'city', 'game', 'custom'], 'aurora'),
    fit: one(d.fit, ['contain', 'cover'], 'cover'),
    custom: d.custom,
    theme: one(d.theme, ['light', 'dark'], 'dark'),
    accent: /^#[a-f\d]{6}$/i.test(d.accent) ? d.accent : '#45a4ff',
    align: one(d.align, ['center', 'left'], 'center'),
    primary: one(d.primary, ['left', 'right'], 'left'),
    speed: positive(d.speed, 20) || 10,
  }
}
// Only portable settings go to the billing profile. No login tokens, presence, files from platform imports or local device telemetry.
export function portable17(p) {
  const base = seatPrefs(p)
  const profiles = mapGames(p.games17, (v, id) => {
    if (!v || typeof v !== 'object') return
    const shooter = shooter17(games[id])
    return {
      audio: Number.isFinite(v.audio) && v.audio >= 0 && v.audio <= 100 ? v.audio : 70,
      window: one(v.window, ['全屏', '无边框', '窗口'], '全屏'),
      ...(shooter
        ? {
            dpi: positive(v.dpi, 64000),
            sens: positive(v.sens, 100),
            crosshair: typeof v.crosshair === 'string' ? v.crosshair.slice(0, 360) : '',
          }
        : { subtitles: v.subtitles !== false }),
      boost: canBoost17(id) && v.boost === true,
      record: id !== 'gta6' && v.record === true,
      warm: v.warm === true,
      name: typeof v.name === 'string' ? v.name.slice(0, 16) : games[id].name,
      game: id,
    }
  })
  const plan = base.plan && profiles[base.plan.game] ? profiles[base.plan.game] : base.plan
  return {
    ...base,
    plan,
    games17: profiles,
    fav: ids(p.fav),
    favoritesInitialized: true,
    pins: ids(p.pins),
    quickOrder: ids(p.quickOrder),
    quickOnly: !!p.quickOnly,
    showDemo: p.showDemo !== false,
    autoplay: typeof p.autoplay === 'boolean' ? p.autoplay : undefined,
    theme: one(p.theme, ['blue', 'lime', 'cyan', 'pink', 'silver'], 'blue'),
    voice: one(p.voice, ['不限', '要开麦', '不开麦'], '不限'),
    startup: one(p.startup, ['home', 'space', 'library', 'lobby'], 'home'),
    libraryView: one(p.libraryView, ['grid', 'list'], 'grid'),
    desktop: desktop(p.desktop),
    desktopAt: positive(p.desktopAt, 1e14),
    nextImage: one(p.nextImage, ['base', 'compat'], null),
    recordBadge:
      typeof p.recordBadge === 'string'
        ? p.recordBadge.slice(0, 100)
        : p.recordBadge === null
          ? null
          : undefined,
    playSave: save(p.playSave),
    savedAt: positive(p.savedAt, 1e14),
    snapshots: Array.isArray(p.snapshots)
      ? p.snapshots
          .slice(0, 3)
          .filter((s) => save(s?.save) && positive(s.time, 1e14))
          .map((s) => ({ save: save(s.save), time: s.time }))
      : [],
    notes: mapGames(p.notes, (x) => (typeof x === 'string' ? x.slice(0, 500) : null)),
    profile:
      typeof p.profile?.name === 'string' &&
      p.profile.name.trim() &&
      Number.isInteger(p.profile.avatar) &&
      p.profile.avatar >= 0 &&
      p.profile.avatar < 12
        ? { name: p.profile.name.trim().slice(0, 12), avatar: p.profile.avatar }
        : undefined,
  }
}
