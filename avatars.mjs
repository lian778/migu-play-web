import { createAvatar } from '@dicebear/core'
import * as adventurer from '@dicebear/adventurer'
export const avatars = [
  'Lemon5',
  'Mia',
  'Zoe9',
  'Muffin',
  'Kat',
  'Hui',
  'Evan',
  'Hachi',
  'Blake',
  'Justin',
  'Nina',
  'Sora',
].map((seed, i) =>
  createAvatar(adventurer, {
    seed,
    backgroundColor: [
      [
        'c4ee82',
        '9adce2',
        'ff997b',
        'f8c866',
        'e8a4df',
        'abb0f3',
        '9bd7b9',
        'ebbe95',
        '77b4ee',
        'c1a9fa',
        'a8c4c5',
        'fec97b',
      ][i],
    ],
    radius: 50,
  }).toDataUri(),
)
import fs from 'node:fs'
for (let i = 0; i < avatars.length; i++) {
  const text = decodeURIComponent(avatars[i].split(',').slice(1).join(','))
  if (!text.includes('<svg')) throw Error('svg')
  fs.writeFileSync('public/players/' + i + '.svg', text)
}
