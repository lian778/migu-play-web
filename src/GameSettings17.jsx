import React, { useState } from 'react'
import { ChevronRight, NotebookPen, Trash2 } from 'lucide-react'
import { useApp, Icon, Toggle } from './base'
import { catalog, games } from './data'
import { displayOptions } from './seatPrefs'
import { shooter17 } from './profile17'
export function defaults17(pref, id) {
  const saved = pref.games17?.[id] || (pref.plan?.game === id ? pref.plan : {})
  return {
    audio: 70,
    window: '全屏',
    subtitles: true,
    ...saved,
    game: id,
    display: pref.display8?.[id] || ['1080p', '均衡', '120 FPS'],
  }
}
export function BasicFields17({ value: v, set }) {
  const patch = (change) => set({ ...v, ...change })
  const id = v.game
  return (
    <div className="fields17">
      {displayOptions.map(([title, ...options], i) => (
        <label key={title}>
          {title}
          <select
            aria-label={title}
            value={v.display[i]}
            onChange={(e) => patch({ display: v.display.map((x, j) => (i === j ? e.target.value : x)) })}
          >
            {options.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      ))}
      <label>
        显示模式
        <select value={v.window} onChange={(e) => patch({ window: e.target.value })}>
          {['全屏', '无边框', '窗口'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="spread17">
        游戏音量 · {v.audio}%
        <input
          aria-label="游戏音量"
          type="range"
          min={0}
          max={100}
          value={v.audio}
          onChange={(e) => patch({ audio: +e.target.value })}
        />
      </label>
      {shooter17(games[id]) ? (
        <>
          <label>
            鼠标 DPI
            <input
              type="number"
              aria-label="鼠标 DPI"
              value={v.dpi ?? ''}
              placeholder="未设置"
              min="1"
              max="64000"
              onChange={(e) => patch({ dpi: e.target.value === '' ? null : +e.target.value })}
            />
          </label>
          <label>
            游戏灵敏度
            <input
              type="number"
              aria-label="游戏灵敏度"
              value={v.sens ?? ''}
              min="0.0001"
              max="100"
              step="any"
              placeholder="未设置"
              onChange={(e) => patch({ sens: e.target.value === '' ? null : +e.target.value })}
            />
          </label>
          {['cs2', 'val'].includes(id) && (
            <label className="spread17">
              准星代码
              <input
                aria-label="准星代码"
                value={v.crosshair || ''}
                maxLength={360}
                placeholder="粘贴游戏内导出的代码"
                onChange={(e) => patch({ crosshair: e.target.value })}
              />
            </label>
          )}
        </>
      ) : (
        <div className="sub17">
          <b>游戏字幕</b>
          <Toggle label="游戏字幕" value={v.subtitles} set={(subtitles) => patch({ subtitles })} />
        </div>
      )}
    </div>
  )
}
export function GameSettings17() {
  const { pref, nav, open, close, update, toast } = useApp()
  const [filter, choose] = useState('')
  const saved = [
    ...new Set([
      pref.plan?.game,
      ...Object.keys(pref.games17 || {}),
      ...Object.keys(pref.display8 || {}),
      ...Object.keys(pref.notes || {}).filter((id) => pref.notes[id]),
    ]),
  ].filter((id) => games[id])
  const recommended = [
    ...new Set([...pref.recent, ...pref.fav, 'val', 'delta', 'lol', 'cs2', 'steam1091500']),
  ]
    .filter((id) => games[id] && !saved.includes(id))
    .slice(0, 5)
  function remove(id) {
    open('confirm', {
      title: '重置' + games[id].name + '的配置？',
      body: '清除这款游戏的画面、操作和启动偏好。游戏存档、备忘和其他游戏的设置不受影响。',
      cta: '重置配置',
      danger: true,
      run: () => {
        const games17 = { ...pref.games17 },
          display8 = { ...pref.display8 }
        delete games17[id]
        delete display8[id]
        update({ games17, display8, plan: pref.plan?.game === id ? null : pref.plan })
        close()
        toast('已重置本游戏配置')
      },
    })
  }
  return (
    <section className="config17">
      <div className="configTop17">
        <h3>按游戏保存</h3>
        <select
          aria-label="为游戏添加配置"
          value={filter}
          onChange={(e) => {
            choose('')
            if (e.target.value) open('plan', e.target.value)
          }}
        >
          <option value="">选择游戏…</option>
          {catalog.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <p>上机自动载入到菜单，启动前可核对。游戏内参数仍需在客户端设置。</p>
      {[...saved, ...recommended].map((id) => {
        const row = pref.games17?.[id]
        const exists = !!(row || pref.display8?.[id])
        return (
          <div className="configRow17" key={id}>
            <button className="gameLink17" onClick={() => nav('game/' + id)}>
              <Icon id={id} size={42} />
            </button>
            <button className="cfgCopy17" onClick={() => open('plan', id)}>
              <b>{games[id].name}</b>
              {exists && (
                <small>
                  {[
                    ...(pref.display8?.[id] || []),
                    row?.dpi && row.dpi + ' DPI',
                    row?.sens && '灵敏度 ' + row.sens,
                    row?.boost && '加速',
                    row?.record && '录屏',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              )}
              {pref.notes[id] && <small>{pref.notes[id]}</small>}
            </button>
            {exists && (
              <button
                className="sq cfgReset17"
                aria-label={'重置' + games[id].name}
                title="重置配置"
                onClick={() => remove(id)}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              className="sq"
              aria-label={games[id].name + '备忘'}
              title="游戏备忘"
              onClick={() => open('memo', id)}
            >
              <NotebookPen size={16} />
            </button>
            <button className="secondary" onClick={() => open('plan', id)}>
              {exists ? '编辑' : '设置'}
              <ChevronRight size={14} />
            </button>
          </div>
        )
      })}
    </section>
  )
}
