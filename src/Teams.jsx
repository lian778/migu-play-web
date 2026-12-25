import { Squad15 } from './Squad15'
import React, { useEffect, useRef, useState } from 'react'
import { catalog, games, voiceOf, matchGame, allowedCaps } from './data.js'
import { useApp, Avatar, Tags, Tag, Icon, Heading, RoomCard, Modal, SearchBox, Empty } from './base.jsx'
import { ArrowUpRight, Plus, Send, Zap, Crown, UsersRound, LogOut } from 'lucide-react'

export function Lobby() {
  const { rooms, open, mine, nav, pref, update } = useApp()
  const [g, setG] = useState(''),
    [voice, setV] = useState('不限'),
    [q, setQ] = useState('')
  const visible = rooms.filter(
    (r) =>
      r.members.length < r.cap &&
      (!g || r.game === g) &&
      (voice === '不限' || voice === voiceOf(r)) &&
      (!q || matchGame(games[r.game], q) || [r.title, r.style, r.mode].join(' ').includes(q)),
  )
  return (
    <div className="page">
      <Heading label="开黑大厅" extra={<Tag>{visible.length} 支招募中</Tag>}>
        <button className="primary" onClick={() => (mine ? nav('team') : open('create'))}>
          {mine ? <UsersRound /> : <Plus />}
          {mine ? '我的小队' : '发起招募'}
        </button>
      </Heading>
      <Squad15
        key={JSON.stringify(pref.squad15 || null)}
        intent={pref.squad15}
        onClear={() => update({ squad15: null })}
      />
      <div className="filters">
        <SearchBox value={q} set={setQ} placeholder="队名、游戏或玩法" />
        <select aria-label="选择游戏" value={g} onChange={(e) => setG(e.target.value)}>
          <option value="">全部游戏</option>
          {catalog
            .filter((g) => g.cap > 1)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
        <select aria-label="语音条件" value={voice} onChange={(e) => setV(e.target.value)}>
          <option value="不限">语音不限</option>
          <option>不开麦</option>
          <option>要开麦</option>
        </select>
        <label className="cb">
          <input
            type="checkbox"
            checked={!pref.showDemo}
            onChange={() => update({ showDemo: !pref.showDemo })}
          />
          只看玩家招募
        </label>
      </div>
      <div className="roomgrid">
        {visible.map((r) => (
          <RoomCard key={r.id} r={r} />
        ))}
      </div>
      {!visible.length && (
        <Empty title="还没有符合条件的队伍" desc="可以换个条件，或自己发起一局。">
          <button
            className="secondary"
            onClick={() => {
              setG('')
              setV('不限')
              setQ('')
              update({ showDemo: true })
            }}
          >
            清空筛选
          </button>
        </Empty>
      )}
      <p className="hint">入队申请保留 2 分钟，离线 45 秒自动释放位置。</p>
    </div>
  )
}
export function RoomDetail({ id }) {
  const { data, mine, nav, open, act, toast, busy, close } = useApp(),
    r = data.rooms.find((r) => r.id === id)
  if (!r)
    return (
      <Modal title="招募已结束">
        <p>这支队伍刚刚解散了。</p>
        <button className="secondary" onClick={() => nav('lobby')}>
          去大厅
        </button>
      </Modal>
    )
  const active = mine?.id === id,
    pending = data.pending.includes(id),
    full = r.members.length >= r.cap
  async function apply() {
    const d = await act({ type: pending ? 'cancel' : 'apply', roomId: id })
    if (!d) return
    if (pending) {
      toast('已撤回申请')
      close()
    } else if (r.demo) {
      nav('team')
      toast('已加入示例队伍')
    } else {
      toast('已提交申请，请等待队长确认')
      nav('team')
    }
  }
  return (
    <Modal wide="roommodal">
      <div
        className="innerBanner"
        style={{
          backgroundImage:
            'linear-gradient(90deg,#13151ce6,transparent),linear-gradient(0deg,#191b21,transparent 65%),url(' +
            games[r.game].hero +
            ')',
        }}
      >
        <div className="row">
          <Icon id={r.game} />
          {games[r.game].name}
          <Tag>{r.demo ? '示例队伍' : '玩家招募'}</Tag>
        </div>
        <h2>{r.title}</h2>
        <Tags r={r} />
      </div>
      <div className="between">
        <b>
          队员　{r.members.length} / {r.cap}
        </b>
        <small>{r.demo ? '演示成员' : '本店玩家'}</small>
      </div>
      <div className="roster">
        {r.members.map((m) => (
          <div key={m.id}>
            <Avatar player={m} size={43} />
            <span>{m.name}</span>
            <small>{m.id === r.hostId ? '队长' : m.ready ? '已准备' : '未准备'}</small>
          </div>
        ))}
        {Array.from({ length: r.cap - r.members.length }, (_, i) => (
          <div key={i}>
            <div className="blank">
              <Plus />
            </div>
            <small>空位</small>
          </div>
        ))}
      </div>
      <p className="hint">
        {active
          ? '已在这支队伍中。'
          : mine
            ? '你已经加入其他小队，请先退出当前队伍。'
            : pending
              ? '队长尚未处理你的申请。'
              : full
                ? '队伍暂时没有空位。'
                : (r.demo ? '示例队自动接纳，队员不会回复消息。' : '申请时队长可见昵称与头像。') +
                  '入队后昵称和头像会在大厅展示，不公开机位号。'}
      </p>
      <div className="actions">
        <button className="secondary" onClick={() => open('game', r.game)}>
          游戏详情
        </button>
        {mine ? (
          <button className="primary" onClick={() => nav('team')}>
            回到我的小队
          </button>
        ) : (
          <button className="primary" onClick={apply} disabled={busy || (full && !pending)}>
            {pending ? '撤回申请' : full ? '队伍已满' : r.demo ? '加入示例队' : '申请加入'}
          </button>
        )}
      </div>
    </Modal>
  )
}
export function Create({ seed }) {
  const { act, busy, nav, close, toast, pref } = useApp()
  const id = games[seed?.name]?.cap > 1 ? seed.name : 'val'
  const [game, setG] = useState(id),
    [mode, setM] = useState(games[id].modes[0]),
    [cap, setC] = useState(games[id].cap),
    [style, setS] = useState(seed?.style || '轻松娱乐'),
    [voice, setV] = useState((seed?.voice || pref.voice) === '要开麦'),
    [title, setT] = useState('')
  const g = games[game]
  async function submit(e) {
    e.preventDefault()
    if (
      await act({ type: 'create', game, mode, cap, style, voice, title: title.trim() || mode + '，一起开黑' })
    ) {
      nav('team')
      toast('招募已发布到同店大厅')
    }
  }
  return (
    <Modal title="发起招募">
      <form className="form" onSubmit={submit}>
        <label>
          想玩什么
          <select
            value={game}
            onChange={(e) => {
              let v = e.target.value
              setG(v)
              setC(games[v].cap)
              setM(games[v].modes[0])
            }}
          >
            {catalog
              .filter((g) => g.cap > 1)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          招募标题
          <input
            maxLength={30}
            value={title}
            onChange={(e) => setT(e.target.value)}
            placeholder={mode + '，一起开黑'}
          />
        </label>
        <div className="pair">
          <label>
            玩法
            <select
              value={mode}
              onChange={(e) => {
                const v = e.target.value
                setM(v)
                const caps = allowedCaps(g, v)
                if (!caps.includes(cap)) setC(caps.at(-1))
              }}
            >
              {g.modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            小队人数
            <select value={cap} onChange={(e) => setC(Number(e.target.value))}>
              {allowedCaps(g, mode).map((i) => (
                <option key={i} value={i}>
                  {i} 人
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="pair">
          <label>
            偏好
            <select value={style} onChange={(e) => setS(e.target.value)}>
              {['轻松娱乐', '认真上分', '新手友好'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            语音
            <select value={voice ? 'yes' : 'no'} onChange={(e) => setV(e.target.value === 'yes')}>
              <option value="no">不开麦</option>
              <option value="yes">要开麦</option>
            </select>
          </label>
        </div>
        <p className="hint">发布后，队名、昵称和头像对本机大厅可见。之前的入队申请将撤回。</p>
        <div className="actions">
          <button type="button" className="secondary" onClick={close}>
            取消
          </button>
          <button className="primary" disabled={busy}>
            确认发布
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function Team() {
  const { data, mine: r, nav, act, open, busy } = useApp()
  const [msg, setMsg] = useState(''),
    log = useRef()
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [data.messages.at(-1)?.id])
  if (!r)
    return (
      <div className="page">
        <Heading label="我的小队">
          <button className="primary" onClick={() => open('create')}>
            <Plus />
            发起招募
          </button>
        </Heading>
        {data.pending.length ? (
          <>
            <h3>等待队长确认</h3>
            <div className="roomgrid">
              {data.rooms
                .filter((r) => data.pending.includes(r.id))
                .map((r) => (
                  <RoomCard key={r.id} r={r} />
                ))}
            </div>
          </>
        ) : (
          <Empty title="还没加入小队" desc="去同店大厅找队友，或者发起一局。">
            <button onClick={() => nav('lobby')} className="secondary">
              去大厅看看
            </button>
          </Empty>
        )}
      </div>
    )
  const amHost = data.me.id === r.hostId,
    my = r.members.find((m) => m.id === data.me.id),
    all = r.members.every((m) => m.ready),
    full = r.members.length === r.cap
  function leave(disband) {
    open('confirm', {
      title: disband ? '解散小队？' : '退出当前小队？',
      body: disband
        ? '招募会关闭，所有队员将离开当前小队。'
        : amHost
          ? '如果还有队员，队长会自动交接给下一位。'
          : '退出后无法再查看本次聊天。',
      cta: disband ? '解散' : '确认退出',
      danger: true,
      run: async () => {
        if (await act({ type: disband ? 'disband' : 'leave' })) nav('lobby')
      },
    })
  }
  async function send(e) {
    e.preventDefault()
    if (msg.trim() && (await act({ type: 'chat', text: msg }))) setMsg('')
  }
  return (
    <div className="page team">
      <Heading label="我的小队" extra={r.demo ? <Tag>示例队伍</Tag> : null}>
        <button className="secondary" onClick={() => leave(false)}>
          <LogOut />
          退出
        </button>
      </Heading>
      <div
        className="teamtop"
        style={{
          backgroundImage: 'linear-gradient(85deg,#161821 5%,#16182144 90%),url(' + games[r.game].hero + ')',
        }}
      >
        <div className="row">
          <Icon id={r.game} />
          {games[r.game].name}
        </div>
        <h2>{r.title}</h2>
        <Tags r={r} />
      </div>
      {data.requests.length > 0 && (
        <div className="panel requests">
          <h3>入队申请</h3>
          {data.requests.map((x) => (
            <div className="row" key={x.id}>
              <Avatar player={x.player} />
              <b>{x.player.name}</b>
              <div className="push row">
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => act({ type: 'reject', requestId: x.id })}
                >
                  拒绝
                </button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => act({ type: 'accept', requestId: x.id })}
                >
                  同意入队
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="teamcols">
        <div className="panel">
          <div className="between">
            <h3>
              {full
                ? all
                  ? '全员已准备'
                  : '人齐了，准备开玩'
                : '还差 ' + (r.cap - r.members.length) + ' 位'}
            </h3>
            <Tag>
              {r.members.length} / {r.cap}
            </Tag>
          </div>
          {r.members.map((m) => (
            <div className="person row" key={m.id}>
              <Avatar player={m} />
              <b>
                {m.name}
                {m.id === my.id ? '（我）' : ''}
              </b>
              {m.id === r.hostId && <Crown size={15} color="#ffc964" />}
              <small className={'push ' + (m.ready ? 'green' : '')}>{m.ready ? '已准备' : '待准备'}</small>
            </div>
          ))}
          <div className="actions">
            <button
              disabled={busy}
              className={my.ready ? 'secondary' : 'primary'}
              onClick={() => act({ type: 'ready', ready: !my.ready })}
            >
              {my.ready ? '取消准备' : '我准备好了'}
            </button>
            <button className={my.ready ? 'primary' : 'secondary'} onClick={() => open('game', r.game)}>
              游戏入口
              <ArrowUpRight />
            </button>
          </div>
          <p className="hint">
            「已准备」由玩家自行确认。每人单独登录，队长在游戏内邀请队友。
            {r.demo ? '示例队员不会实际加入对局。' : ''}
          </p>
          {amHost && (
            <button className="text dangerText" onClick={() => leave(true)}>
              解散小队
            </button>
          )}
        </div>
        <div className="panel chat">
          <div className="between">
            <h3>小队聊天</h3>
            <button className="text" onClick={() => open('warm')}>
              <Zap size={15} />
              等人热身
            </button>
          </div>
          <div className="chatlog" ref={log}>
            {r.demo && <small className="system">本队含示例成员，不会自动回复</small>}
            {data.messages.map((m) =>
              m.system ? (
                <small className="system" key={m.id}>
                  {m.text}
                </small>
              ) : (
                <div className={'bubble ' + (m.playerId === my.id ? 'own' : '')} key={m.id}>
                  <small>{m.name}</small>
                  <span>{m.text}</span>
                </div>
              ),
            )}
          </div>
          <form className="message" onSubmit={send}>
            <input
              placeholder="给队友发消息…"
              aria-label="给队友发消息"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              maxLength={300}
            />
            <button className="primary" disabled={!msg.trim() || busy} aria-label="发送">
              <Send size={17} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
