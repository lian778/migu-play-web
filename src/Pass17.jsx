import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Crown, Play, RefreshCw, Check } from 'lucide-react'
import { Modal, Icon, Toggle, useApp } from './base'
import { games } from './data'
import { tiers } from './offers'
import { passGames, perksFor, PassIntro } from './Perks'
import './pass17.css'

const blank = { games: [], revision: null, tier: '超凡' }
export function usePass17(token, staff, toast) {
  const [model, setModel] = useState(blank)
  const [busy, setBusy] = useState(false)
  const seq = useRef(0),
    writing = useRef(false)
  const load = useCallback(
    async (action) => {
      if (!token || writing.current) return null
      const n = ++seq.current
      if (action) {
        writing.current = true
        setBusy(true)
      }
      try {
        const r = await fetch('/api/pass17' + (staff ? '?view=ops' : ''), {
          method: action ? 'POST' : 'GET',
          headers: {
            'X-Player': token,
            ...(staff ? { 'X-Migu-Staff': sessionStorage.getItem('migu.op15') || '' } : {}),
            ...(action ? { 'Content-Type': 'application/json' } : {}),
          },
          body: action ? JSON.stringify(action) : undefined,
          signal: AbortSignal.timeout(4500),
        })
        const d = await r.json()
        if (seq.current !== n) return null
        if (!r.ok || !Array.isArray(d.games)) {
          if (action) toast(d.error || '包月设置未保存，请刷新')
          setModel({ ...blank, offline: true })
          return null
        }
        setModel(d)
        return d
      } catch {
        if (n === seq.current) {
          setModel({ ...blank, offline: true })
          if (action) toast('保存结果未确认，请重新读取包月清单')
        }
        return null
      } finally {
        if (action) {
          writing.current = false
          setBusy(false)
        }
      }
    },
    [token, staff, toast],
  )
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) load()
    }
    refresh()
    const timer = setInterval(refresh, 5500)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      seq.current++
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])
  return {
    ...model,
    busy,
    refresh: () => load(),
    save: (draft) =>
      load({ type: 'configure', games: draft.games, tier: draft.tier, revision: draft.revision }),
  }
}

export function PassInfo17({ id }) {
  const { commerce: c, open, nav } = useApp()
  const current = perksFor(c, id)
  const g = games[id]
  if (!g) return null
  return (
    <Modal title="网吧特权" wide="subscription17">
      {current.available ? (
        <PassIntro game={id} />
      ) : (
        <div className="subDisabled17">
          <Icon id={id} size={48} />
          <b>{g.name}</b>
          <p>
            {c.pass17?.offline
              ? '暂时无法读取门店包月信息。'
              : c.pass17?.revision == null
                ? '正在同步门店包月清单…'
                : '本店暂未开通这款游戏的包月特权。'}
          </p>
          {c.pass17?.offline && (
            <button className="secondary" onClick={() => c.pass17.refresh()}>
              重新读取
            </button>
          )}
        </div>
      )}
      <div className="actions">
        <button className="secondary" onClick={() => nav('perks')}>
          全部特权
        </button>
        <button className="primary" onClick={() => open('run', id)}>
          <Play size={15} fill="currentColor" />
          立即开玩
        </button>
      </div>
    </Modal>
  )
}

export function PassOps17() {
  const { commerce: c } = useApp()
  const model = c.pass17
  const [edit, set] = useState(null)
  const [saved, confirm] = useState(false)
  const draft = edit || model
  const stale = edit && edit.revision !== model.revision
  const same =
    draft.tier === model.tier && passGames.every((g) => draft.games.includes(g) === model.games.includes(g))
  const update = (fields) => {
    set({ games: draft.games, tier: draft.tier, revision: draft.revision, ...fields })
    confirm(false)
  }
  const change = (id, on) =>
    update({ games: on ? [...draft.games, id] : draft.games.filter((g) => g !== id) })
  const save = async () => {
    if (await model.save(draft)) {
      set(null)
      confirm(true)
    }
  }
  return (
    <section className="opsPass17">
      <header>
        <div>
          <h1>门店包月</h1>
          <p>按游戏选择全店权益。保存后，本店所有机位自动同步，玩家无需领取。</p>
        </div>
        {model.revision !== null && (
          <div className="scopePass17">
            <Crown size={18} />
            已开通 {model.games.length} 款
          </div>
        )}
      </header>
      {model.revision === null ? (
        <div className="subDisabled17">
          {model.offline ? (
            <>
              <p>未取得门店包月清单，请检查机房连接。</p>
              <button className="secondary" onClick={() => model.refresh()}>
                <RefreshCw size={15} />
                重新读取
              </button>
            </>
          ) : (
            '正在同步门店包月清单…'
          )}
        </div>
      ) : (
        <>
          <div className="opsGames17">
            {passGames.map((id) => {
              const on = draft.games.includes(id)
              const details = perksFor({ pass17: draft }, id).details
              return (
                <div key={id} data-subscribed={on}>
                  <Icon id={id} size={46} />
                  <div>
                    <b>{games[id].name}</b>
                    <small>{details.join(' · ')}</small>
                  </div>
                  {id === 'lol' && (
                    <select
                      value={draft.tier}
                      aria-label="英雄联盟档位"
                      disabled={!on || model.busy}
                      onChange={(e) => update({ tier: e.target.value })}
                    >
                      {tiers.map((name) => (
                        <option key={name} value={name}>
                          {name}档
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="switch17" inert={model.busy || undefined}>
                    <span>{on ? '包月' : '未开通'}</span>
                    <Toggle label={games[id].name + '包月'} value={on} set={(v) => change(id, v)} />
                  </div>
                </div>
              )
            })}
          </div>
          <footer>
            <small role="status">
              {stale ? (
                '其他店员已更新，请撤销编辑后重新核对。'
              ) : saved ? (
                <>
                  <Check size={14} /> 已保存，全店机位将自动同步
                </>
              ) : same ? (
                '包月模拟 · 保存不会产生真实费用。'
              ) : (
                '保存后将有 ' + draft.games.length + ' 款游戏在全店生效。'
              )}
            </small>
            {edit && (
              <button
                className="secondary"
                disabled={model.busy}
                onClick={() => {
                  set(null)
                  confirm(false)
                }}
              >
                撤销编辑
              </button>
            )}
            <button className="primary" disabled={!!(model.busy || stale || same)} onClick={save}>
              {model.busy ? '正在保存' : '保存包月设置'}
            </button>
          </footer>
        </>
      )}
    </section>
  )
}
