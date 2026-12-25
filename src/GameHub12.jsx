import { Rank18 } from './Rank18.jsx'
import { StatsBoard19 } from './Stats19'
import { Steam17 } from './Steam17'
import { GameEvent17 } from './Events17'
import { perksFor } from './Perks'
import React, { useState, useEffect } from 'react'
import { ArrowUpRight, ChevronRight, Crown, Trophy, Zap, Gift, NotebookText } from 'lucide-react'
import { Modal, useApp, Avatar } from './base'
import { Ranks13 } from './Ranks13'
import { GuideShelf16 } from './Guides16'
import { useSource12 } from './Bench12'
import { activeOffers } from './reference12'
import { guides12, boards12, clientBoards12 } from './guides12'
import { publishers12 } from './publishers12'

const outward = { target: '_blank', rel: 'noreferrer' }
const when = (t) =>
  new Date(t)
    .toLocaleDateString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .replaceAll('/', '.')
const ends = (item) =>
  item.end ? item.end.slice(5).replace('-', '.') + ' 截止' : item.posted ? when(item.posted) : ''
const hub = (g) => (g.steam ? 'https://store.steampowered.com/news/app/' + g.steam + '?l=schinese' : g.link)
function Row({ item, g, index, full }) {
  return (
    <a className="article12" {...outward} href={item.url}>
      <img src={item.image || g.shots[index % g.shots.length] || g.hero} alt="" />
      <span>
        <b>
          {item.kind === '礼包' ? <Gift size={15} /> : null}
          {item.title}
        </b>
        <small>{item.sub || [item.source, ends(item)].filter(Boolean).join(' · ')}</small>
        {full && item.sub && (
          <small>{[item.source, item.kind, ends(item)].filter(Boolean).join(' · ')}</small>
        )}
      </span>
      <ArrowUpRight size={16} />
    </a>
  )
}
function News12({ g }) {
  const [full, expand] = useState(false),
    [version, retry] = useState(0)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const i = setInterval(() => tick(Date.now()), 15000)
    return () => clearInterval(i)
  }, [])
  const feed = useSource12(g.steam ? 'public-game?game=' + g.id : null, version)
  const list = [
    ...activeOffers(publishers12[g.id] || [], now).filter((x) => x.kind !== '特权'),
    ...(feed?.news || []),
  ]
  const lead = list[0]
  const heading = lead?.kind ? '活动与福利' : '游戏动态'
  return (
    <section id="events12" className="news13">
      <div className="head12">
        <h2>{heading}</h2>
        {list.length > 3 ? (
          <button onClick={() => expand(true)}>
            全部 <ChevronRight size={15} />
          </button>
        ) : (
          <a href={hub(g)} {...outward}>
            {g.steam ? 'Steam 公告' : '游戏官网'} <ArrowUpRight size={14} />
          </a>
        )}
      </div>
      {lead ? (
        <div className={'newsBody13' + (list.length < 2 ? ' single13' : '')}>
          <a
            className={'spot12' + (lead.image?.endsWith('lol-honor.jpg') ? ' honor12' : '')}
            {...outward}
            href={lead.url}
          >
            <div>
              <img src={lead.image || g.shots.at(-1) || g.hero} alt={lead.title} />
              {!lead.image && <b className="steam13">Steam</b>}
            </div>
            <section>
              <span>
                <b>{lead.title}</b>
                <ArrowUpRight size={17} />
              </span>
              <small>{[lead.source, ends(lead), lead.sub].filter(Boolean).join(' · ')}</small>
            </section>
          </a>
          <div className="benefit13">
            {list.slice(1, 3).map((x, i) => (
              <Row key={x.url + i} item={x} index={i} g={g} />
            ))}
          </div>
        </div>
      ) : (
        <div className="fallback12">
          <img src={g.hero} alt="" />
          <p>
            {g.steam
              ? !feed
                ? '正在获取 Steam 公告'
                : feed.unavailable
                  ? '暂时无法连接 Steam。'
                  : '近期没有可显示的 Steam 公告。'
              : '活动与版本信息请查看游戏官网。'}
          </p>
          <div className="links12">
            {feed?.unavailable && <button onClick={() => retry(version + 1)}>重试</button>}
            <a href={hub(g)} {...outward}>
              {g.steam ? '查看公告' : '前往官网'} <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      )}
      {full && (
        <Modal title={g.name + ' · ' + heading} wide="articles12" onClose={() => expand(false)}>
          <p>按北京时间显示。参与、资格核验和领奖均在发布方页面完成。</p>
          {list.map((x, i) => (
            <Row key={x.url + i} item={x} g={g} index={i} full />
          ))}
          <div className="links12">
            <a href={hub(g)} {...outward}>
              {g.steam ? 'Steam 公告' : '游戏官网'} <ArrowUpRight size={14} />
            </a>
          </div>
        </Modal>
      )}
    </section>
  )
}
function Guides12({ g }) {
  const [article, set] = useState(null)
  const guides = guides12[g.id] || []
  const community = g.steam
    ? 'https://steamcommunity.com/app/' +
      g.steam +
      '/guides/?browsefilter=toprated&browsesort=toprated&l=schinese'
    : null
  const featured = g.id === 'val' || g.id === 'delta'
  const articles = guides.map((x, i) => (
    <button key={x.title} className="article12" onClick={() => set({ ...x, index: i })}>
      <img loading="lazy" src={g.shots[i] || g.hero} alt="" />
      <span>
        <small>{x.tag}</small>
        <b>{x.title}</b>
      </span>
      <ChevronRight size={17} />
    </button>
  ))
  return (
    <section id="tips12">
      <div className="head12">
        <h2>游戏攻略</h2>
        {g.id === 'delta' ? (
          <div>
            <a {...outward} href="https://df.qq.com/cp/a20240729directory/">
              官方地图 <ArrowUpRight size={14} />
            </a>
            <a {...outward} href="https://df.qq.com/cp/a20240930tools/">
              改枪工具 <ArrowUpRight size={14} />
            </a>
          </div>
        ) : (
          <a {...outward} href={community || g.link}>
            {community ? '社区攻略' : '游戏官网'} <ArrowUpRight size={14} />
          </a>
        )}
      </div>
      {featured && <GuideShelf16 game={g.id} key={g.id} />}
      {guides.length ? (
        featured ? (
          <details className="g16-extra">
            <summary>更多攻略</summary>
            {articles}
          </details>
        ) : (
          articles
        )
      ) : (
        <div className="basics12">
          <h3>
            <NotebookText size={17} /> 开玩前
          </h3>
          <p>{g.tip}</p>
          {community && (
            <div className="links12">
              <a href={community} {...outward}>
                高评分攻略 <ArrowUpRight size={14} />
              </a>
              <a href={community.replaceAll('toprated', 'mostrecent')} {...outward}>
                最新攻略 <ArrowUpRight size={14} />
              </a>
            </div>
          )}
        </div>
      )}
      {article && (
        <Modal title={article.title} wide="guide12" onClose={() => set(null)}>
          <img src={g.shots[article.index] || g.hero} alt="" />
          <ol>
            {article.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <a href={article.url} {...outward}>
            {article.source} <ArrowUpRight size={14} />
          </a>
        </Modal>
      )}
    </section>
  )
}
const regions = { china: '中国', se_asia: '东南亚', europe: '欧洲', americas: '美洲' }
function Dota12() {
  const [region, choose] = useState('china'),
    [refresh, again] = useState(0)
  const result = useSource12('public-game?game=dota&region=' + region, refresh)
  return (
    <>
      <div className="segment12">
        {Object.entries(regions).map(([k, name]) => (
          <button key={k} aria-pressed={k === region} onClick={() => choose(k)}>
            {name}
          </button>
        ))}
      </div>
      {result?.rows ? (
        <div className="boardList12">
          {result.rows.map((x, i) => (
            <div key={i}>
              <b>{x.rank}</b>
              <span dir="auto">{x.name}</span>
              <small>{x.team}</small>
            </div>
          ))}
        </div>
      ) : !result ? (
        <p>正在读取官方天梯…</p>
      ) : (
        <div className="links12">
          <button onClick={() => again(refresh + 1)}>连接失败，点此重试</button>
        </div>
      )}
      <a className="source12" {...outward} href={'https://www.dota2.com/leaderboards/?l=schinese#' + region}>
        Valve 官方天梯 {result?.posted ? ' · ' + when(result.posted) : ''}
        <ArrowUpRight size={14} />
      </a>
    </>
  )
}
const columns = { average: '三轮平均', fastest: '单轮最快', spread: '稳定性' }
function Local12({ id }) {
  const { open, data, act } = useApp()
  const [metric, sort] = useState('average')
  const players = (data.leaderboard12 || [])
    .filter((x) => x.results[id])
    .sort((a, b) => a.results[id][metric] - b.results[id][metric])
  const mine = players.find((x) => x.id === data.me.id)
  return (
    <div className="local12">
      <div>
        <h3>本店反应挑战</h3>
        <button onClick={() => open('rank12', id)}>
          <Zap size={14} />
          {mine ? '再次挑战' : '开始挑战'}
        </button>
      </div>
      <div className="segment12">
        {Object.entries(columns).map(([k, name]) => (
          <button key={k} onClick={() => sort(k)} aria-pressed={k === metric}>
            {name}
          </button>
        ))}
      </div>
      {players.length ? (
        <div className="boardList12">
          {players.map((x, i) => {
            const score = x.results[id][metric]
            return (
              <div key={x.id}>
                <b>{players.findIndex((p) => p.results[id][metric] === score) + 1}</b>
                <Avatar player={x} size={25} />
                <span>
                  {x.name}
                  {x === mine ? '（我）' : ''}
                </span>
                <small>{score} ms</small>
              </div>
            )
          })}
        </div>
      ) : (
        <p>
          {metric === 'average'
            ? '还没人上榜。完成三轮点击测试后，可用昵称上榜。'
            : metric === 'spread'
              ? '按三轮中最快与最慢的差值排名，差值越小越稳。'
              : '取三轮里最快的一次，反应时间越短越好。'}
        </p>
      )}
      {players.length > 0 && (
        <p>
          {metric === 'spread' ? '按三轮极差从小到大排名。' : '各项取个人最好成绩。'}{' '}
          仅含本地服务的自愿参与者。
        </p>
      )}
      {mine && (
        <button onClick={() => act({ type: 'challenge12', game: id, withdraw: true })}>撤下我的成绩</button>
      )}
    </div>
  )
}
const deltaResults = [
  {
    title: '个人击败',
    competition: '主播巅峰赛总决赛 · 击败榜',
    date: '2026.08.02',
    names: ['昊天', '小向', 'bbFps', 'WBG豪杰', '白鲨.默'],
    source: '三角洲行动官方',
    url: 'https://www.taptap.cn/moment/833139922914248618',
  },
  {
    title: '职业战队',
    competition: '烽火职业联赛 · 夏季总决赛',
    date: '2026.09.25',
    names: ['TES', 'RSG', 'IBG'],
    source: '央视网体育',
    url: 'https://sports.cctv.cn/2026/09/26/ARTIqPgKyOKxLRuoiRqVAoqm260926.shtml',
  },
]
function DeltaRanks12() {
  const [tab, change] = useState(0)
  const result = deltaResults[tab]
  return (
    <>
      <div className="segment12">
        {[...deltaResults.map((x) => x.title), '游戏内榜单'].map((label, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => change(i)}>
            {label}
          </button>
        ))}
      </div>
      {result ? (
        <div className="result12">
          <h3>{result.competition}</h3>
          <small>{result.date} · 已完赛</small>
          <div className="boardList12">
            {result.names.map((name, i) => (
              <div key={name}>
                <b>{i + 1}</b>
                <span>{name}</span>
                {!i && <Trophy size={15} />}
              </div>
            ))}
          </div>
          <a {...outward} className="source12" href={result.url}>
            {result.source} <ArrowUpRight size={14} />
          </a>
        </div>
      ) : (
        <Client12 client={clientBoards12.delta} />
      )}
    </>
  )
}
function Client12({ client }) {
  return (
    <div className="client12">
      <div>
        <Trophy size={19} />
        <h3>{client.tabs.join('　·　')}</h3>
      </div>
      <p>{client.scope}</p>
      <strong>{client.path}</strong>
      <p>在游戏内查看当前名次。</p>
      <a className="source12" href={client.url} {...outward}>
        {client.source} <ArrowUpRight size={14} />
      </a>
    </div>
  )
}
export function Ranks12({ g, mode }) {
  const client = clientBoards12[g.id],
    official = boards12[g.id]
  const has = !!(client || official)
  const [localTab, show] = useState(!has)
  const local = mode ? mode === 'challenge' : localTab
  return (
    <section className="boards12">
      {!mode && (
        <div className="head12">
          <h2>玩家排行榜</h2>
          {has && (
            <button onClick={() => show(!local)}>
              {local ? '返回游戏榜' : '本店挑战榜'} <ChevronRight size={15} />
            </button>
          )}
        </div>
      )}
      {local ? (
        <Local12 id={g.id} />
      ) : g.id === 'dota' ? (
        <Dota12 />
      ) : (
        <>
          {g.id === 'delta' ? <DeltaRanks12 /> : client && <Client12 client={client} />}
          {official?.map((x, i) => (
            <Row item={x} index={i} g={g} key={x.url} />
          ))}
        </>
      )}
    </section>
  )
}
export function Privilege13({ g, fallback }) {
  const { commerce, open } = useApp()
  const p = perksFor(commerce, g.id)
  if (!p.available) return fallback
  return (
    <button className="crown13" onClick={() => open('pass17', g.id)} aria-label={g.name + ' · 查看网吧特权'}>
      <Crown size={16} /> 本店已包月 · {g.id === 'delta' ? p.details[1] : p.details[0]}{' '}
      <ChevronRight size={15} />
    </button>
  )
}
export function GameHub12({ g, part, activate }) {
  const { journal, nav } = useApp()
  const last = journal.all.find((x) => x.game === g.id)
  if (part)
    return (
      <div className="hub13 compact18">
        <div className="race18" id="competition18">
          <Rank18 id={g.id} />
          <GameEvent17 g={g} />
        </div>
        <div className="contextTabs18">
          {[
            ['stats19', '战绩分析'],
            [g.id === 'val' ? 'tips12' : 'events12', g.id === 'val' ? '游戏攻略' : '活动福利'],
            [g.id === 'val' ? 'events12' : 'tips12', g.id === 'val' ? '活动福利' : '游戏攻略'],
            ['ranks12', ['val', 'lol'].includes(g.id) ? '更多榜单' : '排行榜'],
            ['info', '游戏资料'],
          ].map(([k, label]) => (
            <button key={k} data-section18={k} aria-pressed={part === k} onClick={() => activate(k)}>
              {label}
            </button>
          ))}
          {last && (
            <button className="past18" onClick={() => nav('reports/' + last.uid)}>
              上局报告 <ChevronRight size={14} />
            </button>
          )}
        </div>
        <div hidden={part !== 'stats19'}>
          <StatsBoard19 id={g.id} />
        </div>
        {g.steam && <Steam17 g={g} />}
        <div hidden={part !== 'events12'}>
          <News12 g={g} />
        </div>
        <div hidden={part !== 'ranks12'}>
          <Ranks13 g={g} sessions={journal.plays} />
        </div>
        <div hidden={part !== 'tips12'}>
          <Guides12 g={g} />
        </div>
      </div>
    )
  return (
    <div className="hub13">
      {last && (
        <button className="last13" onClick={() => nav('reports/' + last.uid)}>
          上次游戏报告{last.demo ? ' · 演示' : ''}
          <ChevronRight size={14} />
        </button>
      )}
      <GameEvent17 g={g} />
      {g.steam && <Steam17 g={g} />}
      <News12 g={g} />
      <Ranks13 g={g} sessions={journal.plays} />
      <Guides12 g={g} />
    </div>
  )
}
