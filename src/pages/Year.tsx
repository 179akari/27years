import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, leafEntries, stars } from '../data'
import type { Entry } from '../types'
import { TYPE_LABEL } from '../types'

export default function Year() {
  const [entries, setEntries] = useState<Entry[]>([])
  useEffect(() => { fetchEntries().then(setEntries).catch(console.error) }, [])

  const leaves = useMemo(() => leafEntries(entries).filter(e => e.year === 2027), [entries])

  const monthly = useMemo(() => {
    const arr = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, c: 0 }))
    leaves.forEach(e => {
      const d = e.finished_at || e.started_at || e.created_at
      const m = Number(d.slice(5, 7))
      if (m >= 1 && m <= 12) arr[m - 1].c++
    })
    return arr
  }, [leaves])

  const byType = useMemo(() => {
    const r = { reading: 0, watching: 0, other: 0 }
    leaves.forEach(e => { r[e.type]++ })
    return r
  }, [leaves])

  const top = useMemo(() => leaves.filter(e => e.rating != null)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8), [leaves])

  const max = Math.max(...monthly.map(m => m.c), 1)

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Annual report</div>
        <h1 className="page-title">2027 年度回顾</h1>
        <p className="page-sub">只统计最末级条目，不含被包含的父级系列。</p>
      </div>

      <div className="stats-grid">
        <div className="stat-box"><div className="stat-num">{leaves.length}</div><div className="stat-label">总条目</div></div>
        <div className="stat-box"><div className="stat-num">{byType.reading}</div><div className="stat-label">阅读</div></div>
        <div className="stat-box"><div className="stat-num">{byType.watching}</div><div className="stat-label">观影</div></div>
        <div className="stat-box"><div className="stat-num">{byType.other}</div><div className="stat-label">其他</div></div>
      </div>

      <div className="section-head"><h2>月度分布</h2></div>
      <div className="heatmap">
        {monthly.map(({ m, c }) => (
          <div key={m} className={`heat-cell heat-${Math.min(4, Math.ceil(c / max * 4))}`} title={`${m} 月：${c} 条`}>
            {m}
          </div>
        ))}
      </div>

      <div className="section-head"><h2>年度高分</h2></div>
      {top.length === 0 ? <div className="empty">暂无评分</div> : (
        <ol className="top-list">
          {top.map(e => (
            <li key={e.id}>
              <Link to={`/item/${e.id}`}>{e.title} <span style={{ color: 'var(--ink-faint)' }}>· {TYPE_LABEL[e.type]}</span></Link>
              <span className="stars">{stars(e.rating)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
