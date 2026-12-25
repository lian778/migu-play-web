import React, { useState, useEffect } from 'react'
import { CheckCircle2, ChevronRight, FolderClock, Loader2, MonitorCheck, Trophy } from 'lucide-react'
import { Modal, useApp } from './base'

import { gtaMedia } from './gtaMedia'
import { slots17 as slots } from './profile17'
export const saveDescription = (v) =>
  v.place + ' · ' + v.progress + '% · ' + Math.floor(v.minutes / 60) + ' 小时 ' + (v.minutes % 60) + ' 分'
export function GtaDemo() {
  const { pref, update, open, nav, commerce: c } = useApp()
  const [choice, set] = useState(pref.playSave.slot)
  const [phase, progress] = useState(0)
  const save = slots[choice]
  const event = c.orders.find((o) => o.kind === 'event' && ['joined', 'earned'].includes(o.status))
  const [claim, offer] = useState(false)
  useEffect(() => {
    if (phase !== 1) return
    const t = setTimeout(() => {
      update((prev) => ({
        playSave: save,
        recent: ['gta6', ...prev.recent.filter((x) => x !== 'gta6')].slice(0, 6),
        ...(prev.playSave.slot !== choice
          ? { snapshots: [{ time: Date.now(), save: prev.playSave }, ...(prev.snapshots || [])].slice(0, 3) }
          : {}),
      }))
      progress(2)
    }, 900)
    return () => clearTimeout(t)
  }, [phase, choice, save, update])
  useEffect(() => {
    if (phase === 2 && event?.status === 'joined' && !c.busy && !claim) {
      offer(true)
      c.act({ type: 'finish', id: event.id })
    }
  }, [phase, c.busy, event?.status, claim])
  return (
    <Modal title="GTA VI · PC 移植版" wide="vi-modal">
      <div
        className="vi-scene"
        style={{
          backgroundImage:
            'linear-gradient(0deg,#090912e0,transparent 92%),url(' + gtaMedia.shots[[0, 2, 1][choice]] + ')',
        }}
      >
        <span className="vi-tag">概念演示</span>
        <div>
          <h3>{phase === 2 ? '示例存档已载入' : save.place}</h3>
          <span>{phase === 2 ? saveDescription(save) : '当前进度 ' + save.progress + '%'}</span>
        </div>
      </div>
      <p className="vi-warning">
        Rockstar 仅列出 PS5 和 Xbox Series X|S。这里演练菜单的启动与存档流程，不安装或运行游戏。
      </p>
      {phase === 0 ? (
        <>
          <div className="vi-row">
            <b>选择示例存档</b>
            <button className="text green" onClick={() => nav('space/saves')}>
              管理备份
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="vi-list">
            {slots.map((v, i) => (
              <button key={i} aria-pressed={choice === i} onClick={() => set(i)}>
                <FolderClock size={18} />
                <span>
                  {v.place}
                  {pref.playSave.slot === i && <small>使用中</small>}
                </span>
                <em>{v.progress}%</em>
                {choice === i && <CheckCircle2 size={18} />}
              </button>
            ))}
          </div>
          <p className="pc-note">切换时自动备份当前版本，最多保留 3 份。档案记录的是最高进度。</p>
          <div className="actions">
            <button className="secondary" onClick={() => open('film', 'gta6')}>
              官方预告
            </button>
            <button className="primary" onClick={() => progress(1)}>
              <MonitorCheck size={16} />
              模拟载入存档
            </button>
          </div>
        </>
      ) : phase === 1 ? (
        <div role="progressbar" className="vi-working">
          <Loader2 size={18} />
          正在读取本机示例存档…
        </div>
      ) : (
        <>
          <div className="vi-check">
            <CheckCircle2 size={18} />
            存档已保存到「我的 → 桌面与存档」
          </div>
          {event?.status === 'earned' && (
            <button className="text green" onClick={() => open('shop', { kind: 'event' })}>
              领取 30 分钟加速体验券
              <ChevronRight size={15} />
            </button>
          )}
          <div className="actions">
            <button className="secondary" onClick={() => nav('space/saves')}>
              查看存档
            </button>
            <button className="primary" onClick={() => nav('records/gta6')}>
              <Trophy size={17} />
              查看成就
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
