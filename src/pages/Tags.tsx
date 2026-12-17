import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchEntries, leafEntries } from '../data'
import type { Entry } from '../types'

export function Tags() {
  const [entries, setEntries] = useState<Entry[]>([])
  useEffect(() => { fetchEntries().then(setEntries).catch(console.error) }, [])
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    leafEntries(entries).forEach(e => e.tags.forEach(t => m.set(t, (m.get(t) || 0) + 1)))
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
  }, [entries])
  const max = counts[0]?.[1] || 1
  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Index</div>
        <h1 className="page-title">标签</h1>
        <p className="page-sub">按主题串联这一年的阅读与观看。</p>
      </div>
      {counts.length === 0 ? <div className="empty">暂无标签</div> : (
        <div className="tag-cloud">
          {counts.map(([t, c]) => (
            <Link key={t} to={`/tag/${encodeURIComponent(t)}`}
              className={c / max > 0.6 ? 't1' : c / max > 0.3 ? 't2' : 't3'}>
              {t} <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>{c}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export function TagDetail() {
  const { tag } = useParams<{ tag: string }>()
  const [entries, setEntries] = useState<Entry[]>([])
  useEffect(() => { fetchEntries().then(setEntries).catch(console.error) }, [])
  const list = leafEntries(entries).filter(e => e.tags.includes(tag || ''))
  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Tag</div>
        <h1 className="page-title">{tag}</h1>
        <p className="page-sub">共 {list.length} 条记录 · <Link to="/tags" style={{ color: 'var(--accent)' }}>返回标签索引</Link></p>
      </div>
      {list.length === 0 ? <div className="empty">暂无记录</div> : (
        <div className="grid-cards">
          {list.map(e => (
            <Link className="card" to={`/item/${e.id}`} key={e.id}>
              {e.cover_url ? <img className="card-cover" src={e.cover_url} alt={e.title} loading="lazy" />
                : <div className="card-cover ph">{e.title.slice(0, 1)}</div>}
              <div className="card-body"><div className="card-title">{e.title}</div></div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
