import { portable17 } from './profile17'
import { saveDescription } from './GtaDemo'
import React, { useState } from 'react'
import {
  Monitor,
  MonitorCog,
  ChevronRight,
  Check,
  ArrowLeft,
  Archive,
  Clock3,
  RotateCcw,
  X,
} from 'lucide-react'
import { games } from './data'
import { Modal, Heading, useApp, Icon, ActionRow } from './base'
import { DesktopEditor, WindowsPreview, defaultDesktop, wallpaperName } from './Windows'
import { isExtra } from './Pool'

const when = (t) =>
  t
    ? new Date(t).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '初始设置'
const envName = (key) => (key === 'compat' ? '兼容镜像' : '默认镜像')
const current = (pref) => pref.desktop || defaultDesktop
function activeEntries(pool) {
  return (pool?.data?.items || []).filter((i) => i.mine && i.status === 'ready').map((i) => i.id)
}
function usage(pref) {
  const bundle = portable17(pref)
  const s = new Blob([JSON.stringify(bundle)]).size
  return s >= 1000000 ? (s / 1000000).toFixed(2) + ' MB' : Math.max(1, Math.ceil(s / 1000)) + ' KB'
}
export function pinShortcut(id, pref, update, toast) {
  const desktop = current(pref)
  if (desktop.icons.some((i) => i.id === id)) return toast('桌面已有「' + games[id].name + '」')
  const slots = new Set(desktop.icons.map((i) => i.slot))
  let slot = 0
  while (slots.has(slot)) slot++
  if (slot >= 50) return toast('桌面已满，先隐藏一个快捷方式')
  update({ desktop: { ...desktop, icons: [...desktop.icons, { id, slot }] }, desktopAt: Date.now() })
  toast('已添加到 Windows 桌面')
}
export function Desktop17() {
  const { pref, nav, update, toast } = useApp()
  return (
    <div className="page pc-area">
      <Heading label="编辑桌面">
        <button className="secondary" onClick={() => nav('space/windows')}>
          <ArrowLeft />
          返回桌面
        </button>
      </Heading>
      <DesktopEditor
        value={current(pref)}
        onCancel={() => nav('space/windows')}
        onSave={(desktop) => {
          update({ desktop, desktopAt: Date.now() })
          nav('space/windows')
          toast('桌面已保存')
        }}
      />
    </div>
  )
}
export function Overview() {
  const { nav, pref, pool, open, toast } = useApp()
  const desk = current(pref)

  const clicked = (id) => {
    if (isExtra(id) && !ready.some((i) => i.id === id)) {
      toast('请先在自助安装区准备这款游戏')
    }
    open('game', id)
  }
  const ready = (pool.data?.items || []).filter((i) => i.status === 'ready')
  return (
    <>
      <div className="pc-top">
        <WindowsPreview value={desk} onGame={clicked} />
        <div className="pc-profile">
          <div className="pc-profile-head">
            <div className="pc-winmark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div>
              <h3>Windows 桌面</h3>
              <span>{pref.desktopAt ? '已保存 · ' + when(pref.desktopAt) : '本机预览 · 初始桌面'}</span>
            </div>
          </div>
          <div className="pc-data">
            <div>
              <span>壁纸</span>
              <b>{wallpaperName(desk)}</b>
            </div>
            <div>
              <span>主题</span>
              <b>
                <i style={{ background: desk.accent }} />
                {desk.theme === 'light' ? '浅色' : '深色'}
              </b>
            </div>
            <div>
              <span>桌面图标</span>
              <b>{desk.icons.length} 个</b>
            </div>
            <div>
              <span>个人存储</span>
              <b>
                {usage(pref, pool)}
                <em> / 2 GB</em>
              </b>
            </div>
          </div>
          <button className="primary" onClick={() => nav('space/desktop')}>
            编辑桌面
          </button>
          <button className="pc-image" onClick={() => open('images')}>
            <MonitorCog size={16} />
            系统环境
            <span>
              {envName(pref.environment)}
              {pref.nextImage ? ' · 待切换' : ''}
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      {pref.nextImage && (
        <div className="pc-next">
          <Clock3 size={17} />
          <span>
            下次上机使用{envName(pref.nextImage)}
            {pref.nextImage === 'compat' ? '，仅生效一次' : ''}。本次环境保持不变。
          </span>
          <button className="text" onClick={() => open('billing17')}>
            查看上机信息
          </button>
        </div>
      )}
      <p className="pc-note">桌面跟随会员同步。这里预览上机后的布局，不改动本机系统。</p>
    </>
  )
}
export function ImageChoice({ id }) {
  const { pref, open, update, toast, close } = useApp()
  const [selected, set] = useState(pref.nextImage || 'base')
  const options = [
    ['base', '默认镜像', '适合日常上机。机房的 60 TB 无盘游戏库默认挂载。'],
    ['compat', '兼容镜像', '仅用于排查特定游戏的系统组件冲突。下次上机临时使用一次，之后恢复默认。'],
  ]
  return (
    <Modal title={id ? '启动问题排查' : '系统环境'}>
      {id && (
        <div className="pc-save-title">
          <Icon id={id} size={38} />
          <h3>{games[id].name}</h3>
        </div>
      )}
      <p className="desc">
        {id
          ? '请先检查客户端版本、更新进度、账号和游玩资格。只有在提示系统环境不兼容时才尝试切换。'
          : '当前使用' + envName(pref.environment) + '。正常运行时无需切换。'}{' '}
        两种环境共用游戏和个人存档。
      </p>
      <div className="pc-env">
        {options.map(([k, t, d]) => (
          <button key={k} aria-pressed={k === selected} onClick={() => set(k)}>
            <Monitor size={23} />
            <span>
              <b>{t}</b>
              <small>{d}</small>
            </span>
            {k === selected && <Check size={18} />}
          </button>
        ))}
      </div>
      <p className="pc-note">本机仅演练环境选择，不会重启电脑。下机前请先保存进度。</p>
      <div className="actions">
        {pref.nextImage && (
          <button
            className="secondary"
            onClick={() => {
              update({ nextImage: null })
              close()
              toast('已撤销切换')
            }}
          >
            撤销切换
          </button>
        )}
        {pref.nextImage === selected ? (
          <button className="primary" onClick={() => open('billing17')}>
            查看上机信息
          </button>
        ) : (
          <button
            className="primary"
            onClick={() => {
              const target = selected === 'base' && pref.environment !== 'compat' ? null : selected
              update({ nextImage: target })
              close()
              toast(target ? '下次上机使用' + envName(target) : '已保持默认环境')
            }}
          >
            {selected === 'base' && pref.environment !== 'compat' ? '保持默认环境' : '下次上机使用'}
          </button>
        )}
      </div>
    </Modal>
  )
}
export function Saves() {
  const { pref, pool, update, open, toast, close, nav } = useApp()
  const previous = pref.snapshots || []
  const backup = () => ({ time: Date.now(), save: pref.playSave })
  function recover(s) {
    open('confirm', {
      title: '恢复这个版本？',
      body: '将恢复「' + saveDescription(s.save) + '」。当前进度会先保留一份，最多保存最近 3 个版本。',
      cta: '确认恢复',
      run: () => {
        update({
          playSave: s.save,
          snapshots: [backup(), ...previous.filter((t) => t !== s)].slice(0, 3),
          savedAt: Date.now(),
        })
        close()
        toast('已恢复 GTA VI 示例存档')
      },
    })
  }
  return (
    <div className="pc-saves">
      <div className="pc-media">
        <div className="pc-save-title">
          <Icon id="gta6" size={42} />
          <div>
            <h3>GTA VI · PC 移植版</h3>
            <small>示例存档 · {when(pref.savedAt)}</small>
          </div>
        </div>
        <strong>{saveDescription(pref.playSave)}</strong>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              const now = backup()
              update({ snapshots: [now, ...previous].slice(0, 3), savedAt: now.time })
              toast('已备份当前进度')
            }}
          >
            <Archive />
            备份当前进度
          </button>
          <button className="secondary" onClick={() => open('concept')}>
            切换存档
          </button>
        </div>
      </div>
      <div className="pc-version">
        <h3>历史版本</h3>
        {!previous.length && (
          <p className="pc-note">备份后可以切换至另一份示例存档，并在此恢复原先的版本。最多保留 3 份。</p>
        )}
        {previous.map((v, n) => (
          <ActionRow key={v.time} title={saveDescription(v.save)} text={when(v.time)}>
            <button className="text green" onClick={() => recover(v)}>
              <RotateCcw size={15} />
              恢复
            </button>
            <button
              className="sq"
              aria-label={'删除备份 ' + (n + 1)}
              onClick={() =>
                open('confirm', {
                  title: '删除这份备份？',
                  body: '不影响当前存档及其他版本。',
                  danger: true,
                  cta: '确认删除',
                  run: () => {
                    update({ snapshots: previous.filter((t) => t !== v) })
                    close()
                  },
                })
              }
            >
              <X size={16} />
            </button>
          </ActionRow>
        ))}
        <p className="pc-note">个人数据约 {usage(pref, pool)} / 2 GB，按需保存。游戏文件不计入个人空间。</p>
      </div>
      <div className="pc-sectiontitle">
        <h3>官方云存档</h3>
      </div>
      <p className="pc-note">
        由 Steam 客户端管理，不重复备份，不占个人配额。这里显示支持情况，实际同步进度请在客户端核对。
      </p>
      <div className="pc-cloud">
        {[...new Set([...pref.recent, ...pref.fav, ...activeEntries(pool), ...Object.keys(games)])]
          .filter((id) => games[id]?.cloud)
          .slice(0, 6)
          .map((id) => (
            <button key={id} onClick={() => nav('game/' + id)}>
              <Icon id={id} size={36} />
              <span>
                <b>{games[id].name}</b>
                <small>Steam 云 · 待客户端确认</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
      </div>
    </div>
  )
}
