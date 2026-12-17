import { useEffect, useMemo, useState } from 'react'
import { fetchEntries, monthKey, monthLabel, leafEntries } from '../data'
import type { Entry, EntryType } from '../types'
import EntryCard from '../components/EntryCard'

type Filter = 'all' | EntryType

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return leafEntries(entries).filter(e => {
      if (filter !== 'all' && e.type !== filter) return false
      if (!kw) return true
      return [e.title, e.creator, e.note, ...(e.tags || [])]
        .some(v => (v || '').toLowerCase().includes(kw))
    })
  }, [entries, filter, q])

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
      <div className="page-head">
        <div className="page-kicker">Archive 2027</div>
        <h1 className="page-title">时间线</h1>
        <p className="page-sub">这一年读过的书、看过的影像，以及其他值得留下的片段。</p>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          placeholder="搜索标题 / 创作者 / 笔记 / 标签…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <div className="chip-row">
          {(['all', 'reading', 'watching', 'other'] as Filter[]).map(f => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? '全部' : { reading: '阅读', watching: '观影', other: '其他' }[f]}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="empty">暂无记录。登录后到「管理」添加第一条。</div>
      ) : groups.map(([key, list]) => (
        <section className="timeline-month" key={key}>
          <div className="month-label">{monthLabel(key)} <span className="count">· {list.length} 条</span></div>
          <div className="entry-list">
            {list.map(e => <EntryCard key={e.id} entry={e} />)}
          </div>
        </section>
      ))}
    </>
  )
}
