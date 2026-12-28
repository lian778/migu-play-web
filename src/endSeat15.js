import { migrateWarmup203 } from './warmupScore203.js'

// Keep only the one-way close marker while disconnected. Never enqueue the player credential.
const prefix = 'migu.ended15.'
const key = 'migu.key'
const signedOut = 'migu.signedOut19'
const pending = new Set()
function clearSeatStorage() {
  for (const k of Object.keys(sessionStorage)) if (k.startsWith('migu.')) sessionStorage.removeItem(k)
}
// A history entry can predate logout. Only an explicit new check-in unlocks this tab.
export function seatToken({ newPlayer, staff }) {
  if (newPlayer) clearSeatStorage()
  const current = sessionStorage.getItem(key)
  const locked = sessionStorage.getItem(signedOut) || (!current && location.hash === '#signed-out')
  if (!staff && !newPlayer && locked) {
    sessionStorage.setItem(signedOut, '1')
    return null
  }
  sessionStorage.removeItem(signedOut)
  if (!current) sessionStorage.removeItem('migu.warmup.v2')
  const token = current || crypto.randomUUID()
  sessionStorage.setItem(key, token)
  if (newPlayer || location.hash === '#signed-out')
    history.replaceState(
      {},
      '',
      location.pathname + (location.hash === '#signed-out' ? '#home' : location.hash),
    )
  return token
}
async function deliver(marker, immediateToken) {
  if (pending.has(marker)) return
  pending.add(marker)
  try {
    const result = await fetch(immediateToken ? '/api/action' : '/api/seat-end', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(immediateToken ? { 'X-Player': immediateToken } : {}),
      },
      body: JSON.stringify(immediateToken ? { type: 'reset', closeSession: true } : { marker }),
      keepalive: true,
      signal: AbortSignal.timeout(3500),
    })
    if (result.ok) localStorage.setItem(prefix + marker, 'done')
  } catch {
    // The next open menu on this device retries when the local service is available.
  } finally {
    pending.delete(marker)
  }
}
function retry() {
  for (const k of Object.keys(localStorage))
    if (k.startsWith(prefix) && localStorage.getItem(k) === 'pending') deliver(k.slice(prefix.length))
}
let exiting = false
let exit
export function closeSeat(destination) {
  exit(destination)
  return true
}

export async function enterSeat(token, render) {
  // Retry offline logout even on the signed-out screen, without creating a player.
  window.addEventListener('online', retry)
  setInterval(retry, 15000)
  retry()
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && sessionStorage.getItem(key) !== token) location.reload()
  })
  if (!token) {
    const staySignedOut = () => {
      if (location.hash !== '#signed-out') history.replaceState({}, '', '#signed-out')
    }
    window.addEventListener('hashchange', staySignedOut)
    staySignedOut()
    render()
    return
  }
  migrateWarmup203(token)
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token.toLowerCase()))
  const marker = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
  const stamp = prefix + marker
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('migu.end15') : null
  let unmount
  exit = (destination, sibling = false) => {
    // A delayed close notification for an old tab must not end its replacement.
    if (exiting || sessionStorage.getItem(key) !== token) return
    exiting = true
    unmount?.()
    try {
      localStorage.removeItem('migu.warmup.v1.' + token)
    } catch {
      // A blocked legacy store must not interrupt session cleanup.
    }
    clearSeatStorage()
    if (!sibling) {
      try {
        localStorage.setItem(stamp, 'pending')
      } catch {
        /* Still notify other live tabs. */
      }
      channel?.postMessage(marker)
      deliver(marker, token)
    }
    if (destination?.next && !sibling) sessionStorage.setItem(key, destination.next)
    else sessionStorage.setItem(signedOut, '1')
    location.replace('/?session=' + Date.now() + (destination?.next ? '#space' : '#signed-out'))
  }
  const check = () => {
    if (localStorage.getItem(stamp)) exit('', true)
  }
  channel?.addEventListener('message', (e) => {
    if (e.data === marker) exit('', true)
  })
  window.addEventListener('storage', (e) => {
    if (e.key === stamp) check()
  })
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  check()
  if (exiting) return
  unmount = render()
}
