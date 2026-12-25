import { pack9 } from '../src/pack9.js'
import { readFileSync, writeFileSync } from 'node:fs'
const target = {}
const docs = [
  '# V9 新增游戏视频来源',
  '',
  '以下影片来自对应游戏的 Steam 商店页，含本体、英雄、赛季与版本预告。未下载完整视频。逐项检查 HLS 清单、音视频轨道、起始分片和跨域响应。网络与地区限制、发行商改动可能影响可用性。公开发布须另行核验授权。',
  '',
  '|游戏|商店片名|影片 ID|画质|时长|',
  '|---|---|---|---|---|',
]
for (const g of pack9) {
  const { film, original, height } = JSON.parse(
    readFileSync(new URL('../output/film9/' + g.steam + '.verified', import.meta.url)),
  )
  if (film.steam !== g.steam || !film.url.includes('/store_trailers/' + g.steam + '/')) throw Error(g.name)
  film.title = g.name + ' · Steam 商店视频'
  target[g.id] = film
  docs.push(
    '|[' +
      g.name +
      '](https://store.steampowered.com/app/' +
      g.steam +
      '/)|' +
      original.replaceAll('|', '／') +
      '|[' +
      film.movieId +
      '](' +
      film.url +
      ')|' +
      height +
      'p|' +
      film.duration +
      ' 秒|',
  )
}
writeFileSync(
  new URL('../src/steam9.js', import.meta.url),
  '// 公开商店视频索引，原始商店片名见 public/art/v9/films.md\nexport const steam9 = ' +
    JSON.stringify(target, null, 2) +
    '\n',
)
writeFileSync(new URL('../public/art/v9/films.md', import.meta.url), docs.join('\n') + '\n')
