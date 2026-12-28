import { catalog, games as library } from './data.js'
import { spokenNumber202 } from './commentary202.js'

// Prefer the catalogue's spoken aliases over reading platform suffixes or Roman numerals.
function spokenTitle(game) {
  if (game.id === 'cs2') return game.alias.at(-1) + '二'
  if (game.id === 'dota') return game.alias[0] + '二'
  if (game.id === 'gta6') return game.alias.find((alias) => alias.endsWith('手6')) + '的演示'
  if (game.id === 'steam1551360') return game.alias[0]
  if (game.id === 'steam3240220') return game.alias.at(-1)
  if (/[a-z]/i.test(game.name))
    return game.alias.find((alias) => /^[一-龥][一-龥0-9]+$/.test(alias)) || '这款游戏'
  return game.name.replace(/[：\s]/g, '')
}

function readNumber(digits, pos, line) {
  if (digits === '2' && /^(小时|分钟|款)/.test(line.slice(pos + 1))) return '两'
  if (digits.length === 4) return [...digits].map((d) => spokenNumber202(Number(d))).join('')
  return spokenNumber202(Number(digits))
}

export function hours202(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const { id, min, total, count, days, games } = input
  if (typeof id !== 'string' || !Object.hasOwn(library, id)) return null
  if (![7, 30].includes(days) || ![min, total, count, games].every((n) => Number.isSafeInteger(n) && n > 0))
    return null
  if (count > games || games > catalog.length || total > days * 24 * 60) return null
  // The UI counts games with nonzero minutes. Every non-leader has 1 to min−1 minutes.
  const other = games - count
  const remainder = total - count * min
  if (remainder < other || remainder > other * (min - 1)) return null

  const game = library[id]
  const name = '《' + game.name + '》' + (id === 'gta6' ? '的演示' : '')
  const minutes = min % 60
  const duration = (min >= 60 ? Math.floor(min / 60) + '小时' : '') + (minutes ? minutes + '分钟' : '')
  const period = '这' + days + '天'
  const reply = (tone, text) => ({
    tone,
    text,
    speech: text.replace(name, spokenTitle(game)).replace(/\d+/g, readNumber),
  })
  if (count > 1)
    return reply('cheer', period + '，' + name + '玩了' + duration + '。巧了，' + count + '款并列第一！')
  if (min >= days * 120)
    return reply('warm', period + '，' + name + '玩了' + duration + '。记得让眼睛也下个班呀。')
  if (min < 10)
    return reply('warm', period + '，' + name + '玩了' + duration + '。这回是来尝个鲜呀？')
  if (games === 1)
    return reply('warm', period + '，' + name + '玩了' + duration + '。挺入戏呀。')
  if (min * 2 >= total) {
    const comment = min * 2 === total
      ? '正好分走一半时间！'
      : games === 2
        ? '这回你偏心它呀！'
        : '比其他几款加起来还多！'
    return reply('tease', period + '，' + name + '玩了' + duration + '，' + comment)
  }
  if (min * 100 >= total * 45)
    return reply('tease', period + '，' + name + '玩了' + duration + '，差点就占了一半！')
  if (games >= 6)
    return reply('cheer', period + '换着玩了' + games + '款，陪你最久的是' + name + '，' + duration + '。')
  return reply('warm', period + '，' + games + '款里你最偏心' + name + '，给了它' + duration + '。')
}
