// Archived external results, NEVER a device estimate. Each file is the unmodified published scene.
// The order of the two middle presets in the Delta Force article differs from the menu order.
export const reference12 = {
  delta: {
    gpu: 'RTX 4060',
    cpu: 'i9-13900K',
    period: '2024.10',
    slug: '202410/1829104',
    setup: 4,
    values: [
      ['低', 116],
      ['中', 110],
      ['高', 103],
      ['超高', 91],
      ['极高', 81],
      ['极致', 71],
    ],
  },
  cs2: {
    gpu: 'RTX 4060',
    cpu: 'i9-12900KS',
    period: '2023.10',
    slug: '202310/1656651',
    setup: 4,
    values: [
      ['低', 457],
      ['中', 394],
      ['高', 250],
      ['非常高', 186],
    ],
  },
  naraka: {
    gpu: 'RTX 3060',
    cpu: 'i7-11700K',
    period: '2021.07',
    slug: '202107/1404897',
    setup: 6,
    extra: 'SMAA',
    values: [
      ['极低', 201],
      ['低', 170],
      ['中', 133],
      ['高', 101],
      ['极高', 88],
    ],
  },
  steam2358720: {
    gpu: 'RTX 4060',
    cpu: 'i9-13900K',
    period: '2024.08',
    slug: '202408/1802362',
    setup: 7,
    extra: 'TSR 100% · 先行测试',
    values: [
      ['低', 94],
      ['中', 74],
      ['高', 53],
      ['超高', 36],
      ['影视级', 30],
    ],
  },
  val: {
    gpu: 'RTX 2070',
    cpu: 'i9-9900K',
    period: '2020.09',
    source: 'Notebookcheck',
    url: 'https://www.notebookcheck.net/Valorant-laptop-and-desktop-benchmarks.492863.0.html',
    extra: '国际服 · 中档 AF 8× / 高档 FXAA、AF 16×',
    values: [
      ['中', 258],
      ['高', 248],
    ],
  },
}
for (const b of Object.values(reference12)) {
  if (b.slug) {
    b.source = '游民星空'
    b.url = 'https://www.gamersky.com/hardware/' + b.slug + '_2.shtml'
    b.specUrl = 'https://www.gamersky.com/hardware/' + b.slug + '_' + b.setup + '.shtml'
  }
}
export function qualityImage(game, i) {
  return '/art/v12/quality/' + game + '-' + i + '.jpg'
}
export function activeOffers(items, now = Date.now()) {
  const day = new Date(now + 8 * 3600000).toISOString().slice(0, 10)
  return items.filter(
    (x) =>
      (!x.start || x.start <= day) &&
      (!x.end || day <= x.end) &&
      (!x.startAt || Date.parse(x.startAt) <= now) &&
      (!x.endAt || now < Date.parse(x.endAt)),
  )
}
