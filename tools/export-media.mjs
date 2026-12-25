import { steam9 } from '../src/steam9.js'
// UTF-8 BOM allows the Chinese titles to open directly in spreadsheet applications.
import { catalog } from '../src/data.js'
import { coreFilms } from '../src/coreFilms.js'
import { steamFilms } from '../src/steamFilms.js'
import { writeFileSync } from 'node:fs'
import { onsets, gtaFilm } from '../src/playback.js'
const films = { ...coreFilms, ...steamFilms, ...steam9, gta6: gtaFilm }
const header = [
  '游戏',
  '游戏英文名',
  '类型',
  '菜单标识',
  '来源',
  'Steam App ID',
  '影片 ID',
  '影片标题',
  '格式',
  '片长（秒）',
  '预览起点（秒）',
  '来源页',
  '视频 URL',
]
const local = 'http://127.0.0.1:' + (process.env.PORT || 4187)
const rows = catalog.map((g) => {
  const f = films[g.id]
  const source = f.steam
    ? 'https://store.steampowered.com/app/' + f.steam + '/'
    : g.id === 'val'
      ? 'https://playvalorant.com/en-us/'
      : g.id === 'lol'
        ? 'https://www.leagueoflegends.com/en-us/champions/ahri/'
        : g.source
  return [
    g.name,
    g.en,
    g.tag,
    g.id,
    f.steam ? 'Steam' : g.id === 'gta6' ? 'Rockstar Games · 主机版预告' : 'Riot Games',
    f.steam || '',
    f.movieId || '',
    f.title,
    f.url.includes('.m3u8') ? 'HLS / H.264' : 'MP4',
    f.duration,
    onsets[g.id] ?? f.start ?? 13,
    source,
    f.url.startsWith('/') ? local + f.url : f.url,
  ]
})
const csv = [header, ...rows]
  .map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(','))
  .join('\r\n')
writeFileSync(new URL('../游戏视频来源与播放地址.csv', import.meta.url), '\uFEFF' + csv + '\r\n')
console.log(
  rows.length +
    ' 款，Steam ' +
    (Object.keys(steamFilms).length+Object.keys(steam9).length) +
    ' + ' +
    Object.keys(coreFilms).length +
    ' 其他入口 + 1 Rockstar 官方预告',
)
