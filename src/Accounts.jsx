import React, { useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  FileUp,
  Gamepad2,
  LibraryBig,
  ShieldCheck,
  Download,
  Unlink,
  Play,
} from 'lucide-react'
import { useApp, Modal, Toggle, Icon } from './base'
import { games } from './data'
import { accountExample, maxBytes, providers, parseAccountList, saveAccountPreview } from './accountData'
import './accounts.css'

const displayHours = (hours) =>
  hours == null
    ? '未提供时长'
    : (hours > 0 && hours < 0.01 ? '< 0.01' : Number(hours.toFixed(2)).toLocaleString('zh-CN')) + ' 小时'
const displayDate = (t) =>
  new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(t)
function Badge({ provider }) {
  const Mark = provider === 'steam' ? LibraryBig : Gamepad2
  return (
    <span className={'acctBadge acct-' + provider}>
      <Mark size={23} aria-hidden="true" />
    </span>
  )
}
function Choices({ choose }) {
  const { pref } = useApp()
  return (
    <div className="acctChoices">
      {Object.entries(providers).map(([k, name]) => {
        const a = pref.gameAccounts?.[k]
        return (
          <button
            key={k}
            type="button"
            className="acctChoice"
            onClick={() => choose(k)}
            aria-label={name + (a ? ' 管理' : ' 关联')}
          >
            <Badge provider={k} />
            <span className="acctName">
              <b>{name}</b>
              <small>
                {a
                  ? (a.demo ? '示例授权' : '本地导入') + ' · ' + a.items.length + ' 款游戏'
                  : '导入清单或体验授权'}
              </small>
            </span>
            <span className="acctAction">
              {a ? '管理' : '关联'}
              <ChevronRight size={16} />
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Scope() {
  return (
    <div className="acctScope">
      <ShieldCheck size={17} />
      <span>匹配结果只留在当前标签页，清单和时长不对外发送。离开前请移除关联或下机。</span>
    </div>
  )
}
function GameList({ items, readOnly = false, includeTime = true }) {
  const { open } = useApp()
  const As = readOnly ? 'div' : 'button'
  const ordered = includeTime ? [...items].sort((a, b) => (b.hours ?? -1) - (a.hours ?? -1)) : items
  return (
    <div className="acctList">
      {ordered.map(({ id, hours }) => {
        const g = games[id]
        return (
          <As
            key={id}
            className="acctLine"
            {...(!readOnly ? { type: 'button', onClick: () => open('game', id) } : {})}
          >
            <Icon id={id} size={31} />
            <span>{g.name}</span>
            {includeTime && <small>{displayHours(hours)}</small>}
            {!readOnly && <ChevronRight size={16} />}
          </As>
        )
      })}
    </div>
  )
}

function ImportPanel({ provider, choose }) {
  const pick = useRef()
  const [error, showError] = useState('')
  const [reading, busy] = useState(false)
  const isSteam = provider === 'steam'
  async function select(e) {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    showError('')
    busy(true)
    try {
      const ext = file.name.split('.').pop().toLowerCase()
      if (!['json', 'csv'].includes(ext)) throw new Error('请选择 CSV 或 JSON 格式的文件。')
      if (file.size > maxBytes) throw new Error('文件较大，请选 4 MB 以内的清单。')
      const text = await file.text().catch(() => {
        throw new Error('读取失败，请重新选择文件。')
      })
      choose(parseAccountList(text, provider, ext))
    } catch (err) {
      showError(err.message)
    } finally {
      busy(false)
    }
  }
  const template = encodeURIComponent('\uFEFF游戏名称,游玩小时\r\n')
  return (
    <>
      <p className="acctIntro">导入清单，看看哪些游戏在这里能玩。暂未接入 {providers[provider]} 官方登录。</p>
      <div className="acctImport">
        <input
          hidden
          type="file"
          ref={pick}
          accept=".json,.csv"
          aria-label="选择游戏清单"
          onChange={select}
        />
        <button disabled={reading} className="primary" onClick={() => pick.current.click()}>
          <FileUp />
          {reading ? '读取中…' : '导入本地清单'}
        </button>
        <a
          className="text"
          href={'data:text/csv;charset=utf-8,' + template}
          download={providers[provider] + '-游戏清单模板.csv'}
        >
          <Download size={15} />
          下载空白模板
        </a>
      </div>
      {error && (
        <p role="alert" className="acctError">
          {error}
        </p>
      )}
      <details className="acctHelp">
        <summary>支持哪些格式？</summary>
        <p>
          支持自备 CSV 或 JSON，文件使用 UTF-8 编码，最多 4 MB。每款游戏只保留一条，重复记录采用最长时长。
        </p>
        <p>CSV 第一行为「游戏名称,游玩小时」。请填写游戏全名，时长选填。</p>
        <pre>{'游戏名称,游玩小时\n' + (isSteam ? '黑神话：悟空,8.5' : '英雄联盟,12.5')}</pre>
        <p>
          JSON 可使用下列格式。
          {isSteam
            ? '也支持已有的 GetOwnedGames 响应文件，按 appid 匹配，playtime_forever 以分钟计。'
            : '这是本菜单的通用模板，需自行准备清单。'}
        </p>
        <pre>{JSON.stringify({ games: [{ name: isSteam ? 'CS2' : '英雄联盟', hours: 12.5 }] })}</pre>
        <p>仅选择游戏清单。请勿提供密码、密钥或登录凭据。</p>
      </details>
      <button className="acctTry" disabled={reading} onClick={() => choose(accountExample(provider))}>
        <span className="acctPlay">
          <Play size={15} fill="currentColor" />
        </span>
        <span>
          <b>体验授权流程</b>
          <small>使用示例数据，无需登录</small>
        </span>
        <ArrowRight size={17} />
      </button>
    </>
  )
}

function ProviderPanel({ provider, back }) {
  const { pref, update, toast } = useApp()
  const label = providers[provider],
    linked = pref.gameAccounts?.[provider]
  const [mode, setMode] = useState(linked ? 'manage' : 'import')
  const [preview, show] = useState(null)
  const [includeTime, include] = useState(false)
  const choose = (next) => {
    show(next)
    include(next.demo && next.items.some((x) => x.hours !== null))
    setMode('preview')
  }
  const patch = (data) =>
    update((old) => {
      const next = { ...old.gameAccounts }
      if (data) next[provider] = data
      else delete next[provider]
      return { gameAccounts: next }
    })
  const list = mode === 'preview' ? preview : linked
  const hasTime = list?.items.some((x) => x.hours !== null)
  const cancel = () => {
    if (mode === 'preview') {
      show(null)
      setMode('import')
    } else if ((mode === 'remove' || mode === 'import') && linked) setMode('manage')
    else back()
  }
  const confirm = () => {
    patch(saveAccountPreview(preview, includeTime))
    show(null)
    setMode('manage')
    toast(preview.demo ? '已载入示例游戏库' : '已导入 ' + preview.items.length + ' 款游戏')
  }
  const remove = () => {
    patch(null)
    setMode('import')
    toast('已清除本次会话中的 ' + label + ' 游戏库')
  }
  return (
    <div className="acctPanel">
      <button type="button" className="text acctBack" onClick={cancel}>
        <ArrowLeft size={15} />
        {mode === 'preview'
          ? '重新选择'
          : mode === 'remove' || (mode === 'import' && linked)
            ? '返回管理'
            : '切换平台'}
      </button>
      <div className="acctProvider">
        <Badge provider={provider} />
        <div>
          <h3>{label}</h3>
          <small>
            {mode === 'manage'
              ? list.source + ' · ' + displayDate(list.updatedAt)
              : mode === 'remove'
                ? '清除本机数据'
                : mode === 'preview'
                  ? list.source + ' · 待确认'
                  : '本次会话'}
          </small>
        </div>
      </div>
      {mode === 'import' && <ImportPanel provider={provider} choose={choose} />}
      {mode === 'remove' && (
        <>
          <h3>移除 {label} 关联？</h3>
          <p className="acctIntro">
            当前窗口内的 {linked.items.length}{' '}
            款游戏记录和相关时长将清除。原始清单、其他平台和游戏账号不受影响。
          </p>
          <div className="actions">
            <button className="secondary" onClick={cancel}>
              取消
            </button>
            <button className="danger" onClick={remove}>
              确认移除
            </button>
          </div>
        </>
      )}
      {(mode === 'preview' || mode === 'manage') && (
        <>
          <div className="acctStats">
            <b>匹配 {list.items.length} 款</b>
            {list.unmatched > 0 && <small>{list.unmatched} 条未收录</small>}
            {hasTime && (mode === 'manage' || includeTime) && (
              <small>
                已知时长合计 {displayHours(list.items.reduce((sum, x) => sum + (x.hours || 0), 0))}
              </small>
            )}
          </div>
          <GameList
            items={list.items}
            readOnly={mode === 'preview'}
            includeTime={hasTime && (mode === 'manage' || includeTime)}
          />
          {mode === 'preview' ? (
            <>
              {hasTime && (
                <div className="acctToggle">
                  <span>同时保留游玩时长</span>
                  <Toggle label="同时保留游玩时长" value={includeTime} set={include} />
                </div>
              )}
              <p className="acctIntro">
                {list.demo ? '演示授权不会连接真实账号。' : '仅导入匹配的游戏，跳过其他字段和未收录记录。'}
                {linked ? '确认后将替换本平台当前清单。' : ''}
              </p>
              <div className="actions">
                <button className="secondary" onClick={cancel}>
                  取消
                </button>
                <button className="primary" onClick={confirm}>
                  <Check />
                  {list.demo ? '确认演示授权' : '确认导入'}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="acctIntro">
                {list.demo ? '示例记录仅用于体验授权。' : '以上记录来自你导入的文件，更新时请重新选择文件。'}
                游戏资格以官方平台为准。
              </p>
              <div className="actions">
                <button className="text dangerText" onClick={() => setMode('remove')}>
                  <Unlink size={15} />
                  移除关联
                </button>
                <button className="secondary" onClick={() => setMode('import')}>
                  <FileUp />
                  更新清单
                </button>
              </div>
            </>
          )}
        </>
      )}
      {mode !== 'remove' && <Scope />}
    </div>
  )
}

export function Accounts({ initial }) {
  const [provider, set] = useState(Object.hasOwn(providers, initial) ? initial : null)
  return (
    <Modal title="关联游戏库" wide="accountModal">
      {provider ? (
        <ProviderPanel key={provider} provider={provider} back={() => set(null)} />
      ) : (
        <>
          <p className="acctIntro">选择一个平台，导入本地清单或试用示例授权。</p>
          <Choices choose={set} />
          <Scope />
        </>
      )}
    </Modal>
  )
}
