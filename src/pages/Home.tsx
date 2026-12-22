import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, monthKey, monthLabel, leafEntries } from '../data'
import type { Entry, EntryType } from '../types'
import { STATUS_LABEL } from '../types'

type Filter = 'all' | EntryType

const FILTER_LABEL: Record<Filter, string> = {
  all: '全部', reading: '阅读', watching: '观影', other: '其他',
}
const STICKER_COLOR: Record<EntryType, string> = {
  reading: 'green', watching: 'pink', other: 'blue',
}

function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

function LiveStrip({ count }: { count: number }) {
  const now = useClock()
  const year = now.getFullYear()
  const time = now.toLocaleTimeString('zh-CN', { hour12: false })
  const date = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })

  let pct: number, note: string
  if (year < 2027) {
    const target = new Date(2027, 0, 1).getTime()
    const total = target - new Date(2026, 0, 1).getTime()
    pct = Math.max(0, Math.min(100, (target - now.getTime()) / total * 100))
    note = '距 2027'
  } else {
    const start = new Date(2027, 0, 1).getTime()
    const end = new Date(2028, 0, 1).getTime()
    pct = Math.max(0, Math.min(100, (now.getTime() - start) / (end - start) * 100))
    note = '2027 已过'
  }

  return (
    <div className="live-strip reveal">
      <div className="live-cell">
        <div className="live-k">此刻 · Now</div>
        <div className="live-v clock">{time}</div>
        <div className="live-k" style={{ marginTop: 2 }}>{date}</div>
      </div>
      <div className="live-cell">
        <div className="live-k">{note}</div>
        <div className="live-v">{pct.toFixed(1)}<small> %</small></div>
        <div className="live-bar"><i style={{ width: `${100 - pct}%` }} /></div>
      </div>
      <div className="live-cell">
        <div className="live-k">已收录 · Entries</div>
        <div className="live-v">{count}<small> 条</small></div>
        <div className="live-k" style={{ marginTop: 2 }}>最末级记录</div>
      </div>
    </div>
  )
}

function Filmstrip({ label, list }: { label: string; list: Entry[] }) {
  return (
    <section className="filmstrip reveal">
      <div className="film-head">
        <span className="month-label">{label}</span>
        <span className="count">FRAME × {list.length}</span>
      </div>
      <div className="film-frames">
        {list.map((e, idx) => (
          <Link to={`/item/${e.id}`} className="film-frame" key={e.id}>
            {e.cover_url
              ? <img className="fc" src={e.cover_url} alt={e.title} loading="lazy" />
              : <div className="fc ph">{e.title.slice(0, 1)}</div>}
            <div className="fb">
              <div className="fno">NO.{String(idx + 1).padStart(2, '0')} · {monthLabel(monthKey(e)).split('·')[0].trim()}</div>
              <div className="ft">{e.title}</div>
              <div className="fm">{e.creator || FILTER_LABEL[e.type]}</div>
              <span className={`film-sticker ${STICKER_COLOR[e.type]}`}>{STATUS_LABEL[e.status]}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  const leaves = useMemo(() => leafEntries(entries), [entries])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return leaves.filter(e => {
      if (filter !== 'all' && e.type !== filter) return false
      if (!kw) return true
      return [e.title, e.creator, e.note, ...(e.tags || [])]
        .some(v => (v || '').toLowerCase().includes(kw))
    })
  }, [leaves, filter, q])

  const groups = useMemo(() => {
    const m = new Map<string, Entry[]>()
    filtered.forEach(e => {
      const k = monthKey(e)
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(e)
    })
    return Array.from(m.entries())
  }, [filtered])

  return (
    <>
      <div className="page-head reveal">
        <div className="page-kicker">Archive 2027</div>
        <h1 className="page-title">时间线</h1>
        <p className="page-sub">这一年读过的书、看过的影像，以及其他值得留下的片段。像翻一卷胶片，逐格回看。</p>
      </div>

      <LiveStrip count={leaves.length} />

      <div className="toolbar reveal-1">
        <input
          className="search-input"
          placeholder="搜索标题 / 创作者 / 笔记 / 标签…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <div className="chip-row">
          {(['all', 'reading', 'watching', 'other'] as Filter[]).map(f => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
              {FILTER_LABEL[f]}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="empty">暂无记录。登录后到「管理」添加第一条。</div>
      ) : groups.map(([key, list]) => (
        <Filmstrip key={key} label={monthLabel(key)} list={list} />
      ))}
    </>
  )
}
