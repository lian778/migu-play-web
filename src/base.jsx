import React, { useEffect, useRef, createContext, useContext } from 'react'
import { avatars, games, voiceOf } from './data.js'
import { X, MicOff, Mic, Gamepad2, Plus, ChevronRight, Star, Search } from 'lucide-react'
export const State = createContext(null)
export const useApp = () => useContext(State)
export function Avatar({ player, size = 34 }) {
  return (
    <img
      className="avatar"
      alt={player.name}
      title={player.name}
      width={size}
      height={size}
      src={avatars[player.avatar]}
    />
  )
}
export function Icon({ id, size = 28 }) {
  return <img src={games[id].icon} className="gicon" alt="" width={size} height={size} />
}
export function Party({ room, size = 30 }) {
  return (
    <div className="party">
      {room.members.map((m) => (
        <Avatar player={m} key={m.id} size={size} />
      ))}
      {room.members.length < room.cap && (
        <span className="emptyAv" style={{ height: size, width: size }}>
          <Plus size="14" />
        </span>
      )}
      <b>
        {room.members.length}
        <em>/{room.cap}</em>
      </b>
    </div>
  )
}
export function Modal({ title, children, wide = '', onClose }) {
  const { close, snack, adjustDialogs } = useApp(),
    ref = useRef()
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const el = ref.current
    el.showModal()
    adjustDialogs((n) => n + 1)
    el.querySelector('input[autofocus], input[type=search], .miniask input')?.focus()
    return () => {
      el.close()
      adjustDialogs((n) => n - 1)
      if (!document.querySelector('dialog[open]')) document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      className={'modal ' + wide}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        ;(onClose || close)()
      }}
      onClick={(e) => {
        if (e.target === ref.current) (onClose || close)()
      }}
      aria-label={title || '详情'}
    >
      <div className="inside">
        {title && <h2>{title}</h2>}
        <button type="button" aria-label="关闭" className="sq x" onClick={onClose || close}>
          <X />
        </button>
        {children}
        {snack && (
          <div role="status" className="toast">
            {snack}
          </div>
        )}
      </div>
    </dialog>
  )
}
export function Empty({ title, desc, children }) {
  return (
    <div className="empty">
      <Gamepad2 size={36} />
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      {children}
    </div>
  )
}
export function Tag({ children }) {
  return <span className="tag">{children}</span>
}
export function Tags({ r }) {
  return (
    <div className="tags">
      <Tag>{r.mode}</Tag>
      <Tag>{r.style}</Tag>
      <Tag>
        {r.voice ? <Mic size={13} /> : <MicOff size={13} />}
        {voiceOf(r)}
      </Tag>
    </div>
  )
}
export function Heading({ label, extra, children }) {
  return (
    <div className="heading">
      <div className="row">
        <h2>{label}</h2>
        {extra}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function SearchBox({ value, set, placeholder = '搜索游戏或队伍', autoFocus = false }) {
  return (
    <label className="searchbox">
      <Search size={17} />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  )
}
export function StarBtn({ id }) {
  const { pref, update, toast } = useApp(),
    f = pref.fav.includes(id)
  return (
    <button
      type="button"
      aria-pressed={f}
      className={'sq star ' + (f ? 'lit' : '')}
      title={f ? '取消收藏' : '加入收藏'}
      aria-label={(f ? '取消收藏' : '收藏') + games[id].name}
      onClick={() => {
        update({ fav: f ? pref.fav.filter((v) => v !== id) : [id, ...pref.fav] })
        toast(f ? '已取消收藏' : '已加入侧栏收藏')
      }}
    >
      <Star size={17} fill={f ? 'currentColor' : 'none'} />
    </button>
  )
}
export function RoomCard({ r }) {
  const { open, mine, data } = useApp(),
    active = mine?.id === r.id,
    game = games[r.game]
  return (
    <button className="roomcard" onClick={() => open('room', r.id)}>
      <div
        className="cardart"
        style={{ backgroundImage: 'url(' + (r.game === 'val' ? '/art/val-friends.jpg' : game.hero) + ')' }}
      ></div>
      <div className="row gname">
        <Icon id={r.game} size={23} />
        {game.name}
        <span className={'flag ' + (!r.demo ? 'real' : '')}>{r.demo ? '示例' : '玩家招募'}</span>
      </div>
      <h3>{r.title}</h3>
      <Tags r={r} />
      <div className="roomft">
        <Party room={r} />
        <span className="jump">
          {active
            ? '已入队'
            : data.pending.includes(r.id)
              ? '申请中'
              : r.cap <= r.members.length
                ? '已满员'
                : '看这局'}
          <ChevronRight size={15} />
        </span>
      </div>
    </button>
  )
}
export function Toggle({ value, set, label }) {
  return (
    <button
      className={'toggle ' + (value ? 'on' : '')}
      role="switch"
      aria-checked={!!value}
      aria-label={label}
      type="button"
      onClick={() => set(!value)}
    >
      <i />
    </button>
  )
}
export function ActionRow({ title, text, children }) {
  return (
    <div className="actionrow">
      <div>
        <b>{title}</b>
        <p>{text}</p>
      </div>
      {children}
    </div>
  )
}
export function Confirm({ title, body, cta, run, danger = false }) {
  const { close, busy } = useApp()
  return (
    <Modal title={title}>
      <p className="desc">{body}</p>
      <div className="actions">
        <button className="secondary" onClick={close}>
          取消
        </button>
        <button className={danger ? 'danger' : 'primary'} disabled={busy} onClick={run}>
          {cta}
        </button>
      </div>
    </Modal>
  )
}
