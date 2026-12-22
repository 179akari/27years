import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchEntries, fetchCharacters, fetchSources, buildTree, formatDate, stars } from '../data'
import { extractUrl } from '../supabase'
import type { Entry, Character } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL, STATUS_LABEL } from '../types'
import EntryTree from '../components/EntryTree'

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>()
  const [entries, setEntries] = useState<Entry[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [sources, setSources] = useState<{ character_id: string; entry_id: string }[]>([])

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchCharacters().then(setCharacters).catch(console.error)
    fetchSources().then(setSources).catch(console.error)
  }, [])

  const entry = entries.find(e => e.id === id)
  const tree = useMemo(() => buildTree(entries), [entries])

  if (!entry) return <div className="empty">条目不存在或尚未加载。</div>

  const ancestors: Entry[] = []
  let cur = entry
  const seen = new Set<string>()
  while (cur.parent_id && !seen.has(cur.parent_id)) {
    seen.add(cur.parent_id)
    const p = entries.find(e => e.id === cur.parent_id)
    if (!p) break
    ancestors.unshift(p)
    cur = p
  }
  const directChildren = entries.filter(e => e.parent_id === entry.id)
  const rootTree = tree.filter(n => ancestors.length === 0 || n.entry.id === ancestors[0].id)
  const relatedChars = characters.filter(c =>
    sources.some(s => s.character_id === c.id && s.entry_id === entry.id))

  return (
    <>
      <div className="breadcrumb">
        <Link to="/">时间线</Link><span>/</span>
        <Link to={`/${entry.type}`}>{TYPE_LABEL[entry.type]}</Link>
        {ancestors.map(a => (
          <span key={a.id}><span>/</span><Link to={`/item/${a.id}`}>{a.title}</Link></span>
        ))}
        <span>/</span>{entry.title}
      </div>

      <div className="detail-grid">
        <div>
          {entry.cover_url
            ? <img className="detail-cover" src={entry.cover_url} alt={entry.title} />
            : <div className="detail-cover ph">{entry.title.slice(0, 1)}</div>}
        </div>
        <div>
          <div className="page-kicker">No. {entry.id.slice(0, 6).toUpperCase()}</div>
          <h1 className="detail-title">{entry.title}</h1>

          <dl className="detail-fields">
            <dt>类型</dt><dd>{TYPE_LABEL[entry.type]}{entry.subtype ? ` · ${SUBTYPE_LABEL[entry.subtype]}` : ''}</dd>
            {entry.creator && <><dt>创作者</dt><dd>{entry.creator}</dd></>}
            <dt>状态</dt><dd>{STATUS_LABEL[entry.status]}</dd>
            {entry.rating != null && <><dt>评分</dt><dd className="stars">{stars(entry.rating)} {entry.rating.toFixed(1)}</dd></>}
            <dt>开始</dt><dd>{formatDate(entry.started_at)}</dd>
            <dt>完成</dt><dd>{formatDate(entry.finished_at)}</dd>
            {entry.bvid && <><dt>BV 号</dt><dd>{entry.bvid}</dd></>}
            {extractUrl(entry.source_url) && <><dt>来源</dt><dd><a href={extractUrl(entry.source_url)!} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>打开原链接 ↗</a></dd></>}
            {entry.tags.length > 0 && <><dt>标签</dt><dd>{entry.tags.map(t => <Link className="entry-tag" to={`/tag/${encodeURIComponent(t)}`} key={t} style={{ marginRight: 6 }}>{t}</Link>)}</dd></>}
          </dl>

          {entry.note && <div className="detail-note">{entry.note}</div>}

          {relatedChars.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <div className="section-head"><h2>相关人物</h2></div>
              <div className="chip-row">
                {relatedChars.map(c => (
                  <Link className="chip" to={`/character/${c.id}`} key={c.id}>{c.name}</Link>
                ))}
              </div>
            </div>
          )}

          {directChildren.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <div className="section-head"><h2>包含内容</h2><span className="count">{directChildren.length} 条</span></div>
              <EntryTree nodes={rootTree.filter(n => n.entry.id === entry.id)} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
