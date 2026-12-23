import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, leafEntries, monthKey, monthLabel, sortByRecent } from '../data'
import type { Entry, EntryType } from '../types'
import { STATUS_LABEL, TYPE_LABEL } from '../types'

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

function Filmstrip({ list }: { list: Entry[] }) {
  return (
    <section className="filmstrip reveal">
      <div className="film-head">
        <span className="month-label">最近记录 · Latest {list.length}</span>
        <span className="count">FRAME × {list.length}</span>
      </div>
      <div className="film-frames">
        {list.map((e, idx) => (
          <Link to={`/item/${e.id}`} className="film-frame" key={e.id}>
            <img className="fc" src={e.cover_url!} alt={e.title} loading="lazy" />
            <div className="fb">
              <div className="fno">NO.{String(idx + 1).padStart(2, '0')} · {monthLabel(monthKey(e)).split('·')[0].trim()}</div>
              <div className="ft">{e.title}</div>
              <div className="fm">{e.creator || TYPE_LABEL[e.type]}</div>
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

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  const leaves = useMemo(() => leafEntries(entries), [entries])
  // 首页只显示最近看的 3 个有图片的条目，无封面条目不占位
  const recent = useMemo(() => sortByRecent(entries).filter(e => !!e.cover_url).slice(0, 3), [entries])

  return (
    <>
      <div className="page-head reveal">
        <div className="page-kicker">Archive 2027</div>
        <h1 className="page-title">时间线</h1>
        <p className="page-sub">最近留下影像的 3 个片段，点开即可继续往下翻。</p>
      </div>

      <LiveStrip count={leaves.length} />

      {recent.length === 0 ? (
        <div className="empty">还没有带封面的记录，登录后到「管理」添加封面就会显示在这里。</div>
      ) : <Filmstrip list={recent} />}

      <div className="toolbar reveal-1" style={{ justifyContent: 'flex-end' }}>
        <Link className="chip" to="/watching">浏览全部观影 →</Link>
      </div>
    </>
  )
}
