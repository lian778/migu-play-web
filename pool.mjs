import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Demo only. Sizes and time are illustrative. Each ID denotes a single vetted Steam build.
// The 60 TB diskless library is independent of these 1,000 GB.
const total = 1000,
  reserve = 150,
  limit = total - reserve,
  base = 370
const games = [
  ['steam1325200', 80],
  ['steam2420110', 150, true],
  ['steam1778820', 100],
  ['steam1850570', 90, true],
  ['steam1448440', 65, true],
  ['steam750920', 45, true],
  ['steam601150', 35],
  ['steam1627720', 50],
  ['steam1593500', 70],
]
const sizes = new Map(games)
const duration = (id) => 4000 + 60 * sizes.get(id)
const expires = 30 * 60000
const usedGB = (jobs) => jobs.reduce((sum, j) => sum + (j.status === 'waiting' ? 0 : sizes.get(j.id)), base)
const idle = (j) => j?.status === 'ready' && !j.users.length && !j.running?.length

// Release only the caller's reference. A finished copy remains warm until the operator reclaims it.
function advance(jobs, now) {
  for (const j of jobs) {
    if (j.status === 'loading' && now - j.started >= duration(j.id)) j.status = 'ready'
    j.users = j.users.filter((u) => now - u.last < expires)
    // A simulated process may be backgrounded. Its lease is distinct from a library pin.
    j.running = (j.running || []).filter((r) => now - r.last < 6 * 3600000)
  }
  jobs = jobs.filter((j) => j.users.length || j.status === 'ready')
  let free = limit - usedGB(jobs)
  for (const job of jobs) {
    if (job.status !== 'waiting') continue
    const size = sizes.get(job.id)
    if (free < size) break // FIFO. A new small job cannot jump the queue.
    job.status = 'loading'
    job.started = now
    free -= size
  }
  return jobs
}

export function createPool(dataDir, clock = Date.now) {
  const file = join(dataDir, 'pool.json')
  let saved = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : games.filter(([, , cached]) => cached).map(([id]) => ({ id, status: 'ready', users: [] }))

  return (key, body = { type: 'state' }) => {
    if (!key || !body || !['state', 'resume', 'release', 'install', 'remove', 'reclaim','play','stop'].includes(body.type))
      throw new Error('无法识别本次操作')
    const { type, id } = body
    const now = clock()
    let jobs = advance(structuredClone(saved), now)
    const mine = (job) => job?.users.find((u) => u.key === key)
    if (type === 'release') {
      for (const job of jobs) {
        job.users = job.users.filter((u) => u.key !== key)
        job.running = job.running.filter(r => r.key !== key)
      }
    } else if (type === 'resume') {
      if (!Array.isArray(body.ids)) throw new Error('请提供要恢复的游戏清单')
      const requested = new Set(body.ids)
      for (const job of jobs) {
        if (job.status === 'ready' && requested.has(job.id) && !mine(job)) {
          job.users.push({ key, last: now })
        }
      }
    } else if (type !== 'state') {
      if (!sizes.has(id)) throw new Error('这款游戏不在自助安装目录中')
      let job = jobs.find((j) => j.id === id)
      if (type === 'play' || type === 'stop') {
        if (typeof body.run !== 'string' || !/^[a-f0-9-]{36}$/.test(body.run)) throw new Error('缺少本次启动编号')
        if (job) job.running = job.running.filter(r=>r.key!==key || r.run!==body.run)
        if (type === 'play') {
          if (job?.status!=='ready') throw new Error('游戏尚未就绪，无法登记占用')
          job.running.push({key,run:body.run,last:now})
        }
      } else if (type === 'install') {
        if (!job) {
          job = { id, status: 'waiting', users: [] }
          jobs.push(job)
        }
        if (!mine(job)) job.users.push({ key, last: now })
      } else if (type === 'remove') {
        if (!mine(job)) throw new Error('本次上机没有这款游戏的安装记录')
        job.users = job.users.filter((u) => u.key !== key)
      } else {
        if (!idle(job)) throw new Error('只能回收已完成且无人使用的游戏')
        jobs = jobs.filter((j) => j !== job)
      }
    }
    if (type !== 'state') jobs = advance(jobs, now)
    for (const j of jobs) {
      const user = mine(j)
      if (user && now - user.last > 60000) user.last = now
    }
    const used = usedGB(jobs)
    if (!(used >= base && used <= limit)) throw new Error('机房容量异常，请核对安装记录')
    const next = JSON.stringify(jobs)
    if (next !== JSON.stringify(saved)) {
      mkdirSync(dataDir, { recursive: true })
      writeFileSync(file + '.tmp', next, { mode: 0o600 })
      renameSync(file + '.tmp', file)
      saved = jobs
    }

    const queue = jobs.filter((j) => j.status === 'waiting')
    const items = games.map(([id, size]) => {
      const j = jobs.find((job) => job.id === id)
      const status = j?.status || 'available'
      const progress =
        status === 'ready'
          ? 100
          : status === 'loading'
            ? Math.max(0, Math.min(99, Math.floor(((now - j.started) * 100) / duration(id))))
            : 0
      return {
        id,
        size,
        status,
        mine: !!mine(j),
        position: queue.indexOf(j) + 1,
        progress,
        running: j?.running?.length || 0,
        canReclaim: idle(j),
      }
    })
    const reclaimable = items.reduce((sum, item) => sum + (item.canReclaim ? item.size : 0), 0)
    return { total, reserve, limit, used, free: limit - used, base, reclaimable, items }
  }
}
