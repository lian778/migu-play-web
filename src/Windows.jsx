import React, { useEffect, useRef, useState } from 'react'
import {
  Check,
  Monitor,
  Search,
  Volume2,
  Wifi,
  Upload,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  X,
  ChevronUp,
} from 'lucide-react'
import { games, catalog } from './data'
import './windows.css'

const themes = [
  ['aurora', '星空雪峰', '/art/windows/aurora.jpg'],
  ['peaks', '晨曦湖畔', '/art/windows/peaks.jpg'],
  ['city', 'GTA VI · 罪恶都市', '/art/gta6/vice-city.jpg'],
  ['game', '无畏契约', '/art/val-night.jpg'],
]
const colors = [
  ['湛蓝', '#45a4ff'],
  ['薄荷', '#4adbbc'],
  ['草绿', '#78c85e'],
  ['琥珀', '#ffa636'],
  ['珊瑚', '#fd6274'],
  ['紫罗兰', '#aa87ff'],
]
const rows = 5,
  cols = 10
const starting = ['lol', 'val', 'cs2', 'gta6', 'pubg', 'delta', 'naraka']
export const defaultDesktop = {
  wallpaper: 'aurora',
  custom: '',
  fit: 'cover',
  theme: 'dark',
  accent: colors[0][1],
  align: 'center',
  icons: starting.map((id, slot) => ({ id, slot })),
  speed: 10,
  primary: 'left',
}
const jpeg = (value) =>
  typeof value === 'string' &&
  value.length <= 250000 &&
  /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(value)
const wallpaper = (v) =>
  v?.wallpaper === 'custom' && jpeg(v.custom)
    ? ['custom', '我的图片', v.custom]
    : themes.find(([id]) => id === v?.wallpaper) || themes[0]
export const wallpaperName = (v) => wallpaper(v)[1]
function Clock() {
  const [now, set] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <span className="wd-clock">
      {now.toTimeString().slice(0, 5)}
      <br />
      {now.getFullYear()}/{now.getMonth() + 1}/{now.getDate()}
    </span>
  )
}
function Taskbar({ align }) {
  return (
    <div aria-hidden="true" className={'wd-bar wd-align-' + align}>
      <div className="wd-apps">
        <span className="wd-start">
          <i />
          <i />
          <i />
          <i />
        </span>
        <Search />
        <span className="wd-files" />
        <img src="/mark.svg" alt="" />
        <span className="wd-browser" />
      </div>
      <div className="wd-tray">
        <ChevronUp />
        <span>中</span>
        <Wifi />
        <Volume2 />
        <Clock />
      </div>
    </div>
  )
}
const locate = (slot) => ({ gridRow: 1 + (slot % rows), gridColumn: 1 + Math.floor(slot / rows) })
const within = (s, d) =>
  s + d >= 0 &&
  s + d < rows * cols &&
  (Math.abs(d) === rows || Math.floor(s / rows) === Math.floor((s + d) / rows))
const keys = { ArrowLeft: -rows, ArrowRight: rows, ArrowUp: -1, ArrowDown: 1 }
function Desktop({ value: v, onGame, onMove, active }) {
  const editor = !!onMove
  const drag = useRef(null),
    grid = useRef(null)
  const [dest, setDest] = useState(null)
  const start = (e, item) => {
    if (!editor || e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { item, x: e.clientX, y: e.clientY, ptr: e.pointerId }
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.ptr !== e.pointerId) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) {
      setDest(null)
      return
    }
    const r = grid.current.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) * cols) / r.width),
      y = Math.floor(((e.clientY - r.top) * rows) / r.height)
    setDest(x < 0 || x >= cols || y < 0 || y >= rows ? null : x * rows + y)
  }
  const stop = () => {
    drag.current = null
    setDest(null)
  }
  const drop = (e) => {
    if (drag.current && e.pointerId === drag.current.ptr && dest != null) onMove(drag.current.item, dest)
    stop()
  }
  return (
    <div className="wd-desktop" style={{ '--wd-accent': v.accent }}>
      <div
        className={'wd-screen wd-' + v.theme + (editor ? ' wd-editable' : '')}
        role="group"
        aria-label="Windows 桌面预览"
      >
        <img
          alt=""
          className="wd-wall"
          src={wallpaper(v)[2]}
          style={{ objectFit: v.fit }}
          draggable={false}
        />
        <div className="wd-grid" ref={grid}>
          {v.icons.map((item) => {
            const { id, slot } = item,
              g = games[id]
            if (!g) return null
            return (
              <button
                key={id}
                type="button"
                style={locate(slot)}
                className={'wd-shortcut' + (editor && id === active ? ' wd-current' : '')}
                onClick={() => onGame?.(id)}
                aria-label={(editor ? '选中' : '打开') + g.name}
                aria-pressed={editor ? id === active : undefined}
                title={g.name + (editor ? ' · 拖动或按方向键移动' : '')}
                onKeyDown={(e) => {
                  if (editor && Object.hasOwn(keys, e.key)) {
                    e.preventDefault()
                    e.stopPropagation()
                    const d = keys[e.key]
                    if (within(slot, d)) onMove(item, slot + d)
                  }
                }}
                onPointerDown={(e) => start(e, item)}
                onPointerMove={move}
                onPointerUp={drop}
                onLostPointerCapture={stop}
                onPointerCancel={stop}
              >
                <span>
                  <img src={g.icon} alt="" draggable={false} />
                  <i>↗</i>
                </span>
                <span>{g.name}</span>
              </button>
            )
          })}
          {dest !== null && <div className="wd-landing" style={locate(dest)} />}
        </div>
        <Taskbar align={v.align} />
      </div>
    </div>
  )
}
export function WindowsPreview({ value, onGame }) {
  return <Desktop value={{ ...defaultDesktop, ...value }} onGame={onGame} />
}

async function resize(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw new Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片')
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error('无法打开图片，请换一张试试')
  })
  try {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    let size = Math.min(1, 1920 / bmp.width, 1200 / bmp.height)
    for (let i = 0; i < 5; i++, size *= 0.72) {
      canvas.width = Math.max(1, Math.round(size * bmp.width))
      canvas.height = Math.max(1, Math.round(size * bmp.height))
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
      const result = canvas.toDataURL('image/jpeg', 0.89 - i * 0.045)
      if (result.startsWith('data:image/jpeg;base64,') && result.length <= 250000) return result
    }
    throw new Error('图片压缩失败，请换一张尺寸更小的图片')
  } finally {
    bmp.close()
  }
}
function Segments({ name, options, selected, choose }) {
  return (
    <div className="wd-segments" role="group" aria-label={name}>
      {options.map(([id, title]) => (
        <button type="button" key={id} aria-pressed={id === selected} onClick={() => choose(id)}>
          {title}
        </button>
      ))}
    </div>
  )
}
const tabs = [
  ['wall', '壁纸'],
  ['look', '主题'],
  ['icon', '图标'],
  ['mouse', '鼠标'],
]
export function DesktopEditor({ value, onCancel, onSave }) {
  const [v, set] = useState(() => ({
    ...defaultDesktop,
    ...value,
    custom: jpeg(value?.custom) ? value.custom : '',
  }))
  const [tab, select] = useState('wall'),
    [active, focus] = useState(v.icons[0]?.id)
  const [status, say] = useState(''),
    [busy, lock] = useState(false),
    upload = useRef(null)
  const patch = (p) => set((s) => ({ ...s, ...p }))
  const item = v.icons.find((x) => x.id === active)
  const other = catalog.filter((g) => !v.icons.some((x) => x.id === g.id))
  const move = (source, dest) => {
    patch({
      icons: v.icons.map((x) =>
        x.id === source.id ? { ...source, slot: dest } : x.slot === dest ? { ...x, slot: source.slot } : x,
      ),
    })
    focus(source.id)
    select('icon')
  }
  const add = (id) => {
    if (!id) return
    let slot = 0
    while (v.icons.some((x) => x.slot === slot)) slot++
    if (slot >= cols * rows) return
    patch({ icons: [...v.icons, { id, slot }] })
    focus(id)
  }
  const remove = () => {
    const icons = v.icons.filter((x) => x.id !== active)
    patch({ icons })
    focus(icons[0]?.id)
  }
  const load = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    lock(true)
    say('')
    try {
      patch({ custom: await resize(file), wallpaper: 'custom' })
    } catch (err) {
      say(err.message)
    } finally {
      lock(false)
    }
  }
  return (
    <section className="wd-editor" aria-label="桌面编辑器">
      <div className="wd-work">
        <div className="wd-live">
          <Desktop
            value={v}
            onMove={move}
            active={tab === 'icon' ? active : null}
            onGame={(id) => {
              focus(id)
              select('icon')
            }}
          />
          <div className="wd-tip">
            <Monitor size={16} />
            拖动图标调整位置，或选中后使用方向键。保存后应用到空间预览。
          </div>
        </div>
        <div className="wd-controls">
          <Segments name="桌面选项" options={tabs} selected={tab} choose={select} />
          {tab === 'wall' && (
            <>
              <div className="wd-picks">
                {[...themes, ...(v.custom ? [['custom', '我的图片', v.custom]] : [])].map(
                  ([id, title, src]) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={'壁纸 · ' + title}
                      aria-pressed={id === v.wallpaper}
                      onClick={() => patch({ wallpaper: id })}
                      disabled={busy}
                    >
                      <img src={src} alt="" />
                      <span>{title}</span>
                      {v.wallpaper === id && <Check />}
                    </button>
                  ),
                )}
              </div>
              <input
                type="file"
                ref={upload}
                aria-label="选择壁纸文件"
                accept="image/png,image/webp,image/jpeg"
                hidden
                onChange={load}
              />
              <div className="wd-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => upload.current.click()}
                  disabled={busy}
                >
                  <Upload size={16} />
                  {busy ? '处理图片…' : '上传壁纸'}
                </button>
                {v.custom && (
                  <button
                    type="button"
                    className="wd-link"
                    disabled={busy}
                    onClick={() =>
                      patch({ custom: '', wallpaper: v.wallpaper === 'custom' ? 'aurora' : v.wallpaper })
                    }
                  >
                    移除图片
                  </button>
                )}
              </div>
              <small role="status">
                {status || 'JPG、PNG、WebP，最大 12 MB。在本机压缩后随桌面设置保存。'}
              </small>
              <Segments
                name="壁纸显示方式"
                options={[
                  ['cover', '填充'],
                  ['contain', '适应'],
                ]}
                selected={v.fit}
                choose={(fit) => patch({ fit })}
              />
            </>
          )}
          {tab === 'look' && (
            <>
              <strong>Windows 外观</strong>
              <Segments
                name="Windows 外观"
                options={[
                  ['dark', '深色'],
                  ['light', '浅色'],
                ]}
                selected={v.theme}
                choose={(theme) => patch({ theme })}
              />
              <strong>强调色</strong>
              <div className="wd-colors">
                {colors.map(([name, c]) => (
                  <button
                    type="button"
                    key={c}
                    style={{ background: c }}
                    onClick={() => patch({ accent: c })}
                    aria-pressed={v.accent === c}
                    aria-label={'Windows 强调色 · ' + name}
                  >
                    {c === v.accent && <Check size={17} />}
                  </button>
                ))}
              </div>
              <strong>任务栏位置</strong>
              <Segments
                name="任务栏位置"
                options={[
                  ['center', '居中'],
                  ['left', '靠左'],
                ]}
                selected={v.align}
                choose={(align) => patch({ align })}
              />
              <small>主题和强调色用于桌面任务栏，游戏菜单保持深色。</small>
            </>
          )}
          {tab === 'icon' && (
            <>
              <label>
                添加快捷方式
                <select
                  aria-label="添加快捷方式"
                  value=""
                  onChange={(e) => add(e.target.value)}
                  disabled={v.icons.length >= cols * rows}
                >
                  <option value="">{v.icons.length >= cols * rows ? '桌面已满' : '选择游戏'}</option>
                  {other.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              {item && (
                <>
                  <label>
                    选中图标
                    <select aria-label="选中图标" value={active} onChange={(e) => focus(e.target.value)}>
                      {v.icons.map(({ id }) => (
                        <option key={id} value={id}>
                          {games[id]?.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="wd-arrows">
                    {[
                      [ArrowLeft, -rows, '左'],
                      [ArrowRight, rows, '右'],
                      [ArrowUp, -1, '上'],
                      [ArrowDown, 1, '下'],
                    ].map(([I, d, name]) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => move(item, item.slot + d)}
                        aria-label={'向' + name + '移动图标'}
                        disabled={!within(item.slot, d)}
                      >
                        <I size={18} />
                      </button>
                    ))}
                  </div>
                  <div className="wd-line">
                    <small aria-live="polite">
                      第 {Math.floor(item.slot / rows) + 1} 列，第 {(item.slot % rows) + 1} 行
                    </small>
                    <button type="button" className="wd-link" onClick={remove}>
                      <X size={15} />
                      隐藏图标
                    </button>
                  </div>
                </>
              )}
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  patch({ icons: defaultDesktop.icons })
                  focus(defaultDesktop.icons[0].id)
                }}
              >
                恢复默认排列
              </button>
              <small>隐藏只会移除快捷方式，游戏和存档会保留。</small>
            </>
          )}
          {tab === 'mouse' && (
            <>
              <div className="wd-line">
                <strong>指针速度</strong>
                <span>{v.speed} / 20</span>
              </div>
              <input
                type="range"
                aria-label="指针速度"
                min="1"
                max="20"
                value={v.speed}
                onChange={(e) => patch({ speed: Number(e.target.value) })}
              />
              <strong>鼠标主按键</strong>
              <Segments
                name="鼠标主按键"
                options={[
                  ['left', '左键'],
                  ['right', '右键'],
                ]}
                selected={v.primary}
                choose={(primary) => patch({ primary })}
              />
              <small>此处只记录偏好，不会改动本机鼠标设置。</small>
              <button
                type="button"
                className="secondary"
                onClick={() => patch({ speed: 10, primary: 'left' })}
              >
                恢复默认鼠标设置
              </button>
            </>
          )}
        </div>
      </div>
      <div className="wd-footer">
        <button type="button" className="secondary" onClick={onCancel}>
          取消
        </button>
        <button type="button" className="primary" disabled={busy} onClick={() => onSave(v)}>
          保存桌面
        </button>
      </div>
    </section>
  )
}
