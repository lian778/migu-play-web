// Scores belong to one tab's current check-in. A player credential must never
// be part of a persistent storage key, even after a crash or an abrupt exit.
const key = 'migu.warmup.v2'

export function warmupBest203(player) {
  try {
    if (!player || sessionStorage.getItem('migu.key') !== player) return null
    const n = Number(sessionStorage.getItem(key))
    return n > 0 && Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

export function saveWarmup203(player, score) {
  try {
    if (!player || sessionStorage.getItem('migu.key') !== player || !Number.isFinite(score) || score <= 0)
      return false
    const before = warmupBest203(player)
    if (before == null || score < before) sessionStorage.setItem(key, String(score))
    return true
  } catch {
    return false
  }
}

// Touch only this session's v1 entry. Preserve it if a migration cannot be saved.
export function migrateWarmup203(player) {
  try {
    if (!player || sessionStorage.getItem('migu.key') !== player) return
    const legacy = 'migu.warmup.v1.' + player
    const raw = localStorage.getItem(legacy)
    if (raw != null && saveWarmup203(player, Number(raw))) localStorage.removeItem(legacy)
  } catch {
    // Storage may be blocked. The challenge can still run in memory.
  }
}
