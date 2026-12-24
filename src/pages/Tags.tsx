import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchEntries, fetchCharacters, fetchRelations, leafEntries, relationStats } from '../data'
import type { Character, CharacterRelation, Entry } from '../types'

export function Tags() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [relations, setRelations] = useState<CharacterRelation[]>([])
  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchRelations().then(setRelations).catch(console.error)
  }, [])

  const leaves = useMemo(() => leafEntries(entries), [entries])
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    leaves.forEach(e => e.tags.forEach(t => m.set(t, (m.get(t) || 0) + 1)))
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
  }, [leaves])
  const relCounts = useMemo(() => relationStats(relations), [relations])
  const max = counts[0]?.[1] || 1
  const maxRel = relCounts[0]?.[1] || 1
  const all = useMemo(() => [...counts, ...relCounts].sort((a, b) => b[1] - a[1]), [counts, relCounts])

  return (
    <>
      <div className="page-head reveal">
        <div className="page-kicker">Index</div>
        <h1 className="page-title">标签</h1>
        <p className="page-sub">按主题串联这一年的阅读与观看；人物关系也作为一类标签被统计。</p>
      </div>

      <div className="live-strip reveal">
        <div className="live-cell">
          <div className="live-k">标签总数 · Tags</div>
          <div className="live-v">{all.length}<small> 个</small></div>
        </div>
        <div className="live-cell">
          <div className="live-k">关系种类 · Relations</div>
          <div className="live-v">{relCounts.length}<small> 种</small></div>
        </div>
        <div className="live-cell">
          <div className="live-k">最常写下 · Top</div>
          <div className="live-v tag-name">{all[0]?.[0] || '—'}</div>
        </div>
      </div>

      <section className="filmstrip reveal">
        <div className="film-head">
          <span className="month-label">类型</span>
          <span className="count">TYPE × {counts.length}</span>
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
      </section>

      <section className="filmstrip rel reveal">
        <div className="film-head">
          <span className="month-label rel-label">关系</span>
          <span className="count">RELATION × {relCounts.length}</span>
        </div>
        {relCounts.length === 0 ? <div className="empty">暂无关系标签</div> : (
          <div className="tag-cloud">
            {relCounts.map(([t, c]) => (
              <Link key={t} to={`/relation/${encodeURIComponent(t)}`}
                className={c / maxRel > 0.6 ? 'r1' : c / maxRel > 0.3 ? 'r2' : 'r3'}>
                {t} <em>{c}</em>
              </Link>
            ))}
          </div>
        )}
      </section>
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

/** 点击关系标签进入：展示所有带该关系的人物配对 */
export function RelationDetail() {
  const { relation } = useParams<{ relation: string }>()
  const navigate = useNavigate()
  const [chars, setChars] = useState<Character[]>([])
  const [relations, setRelations] = useState<CharacterRelation[]>([])
  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchRelations().then(setRelations).catch(console.error)
  }, [])
  const byId = useMemo(() => new Map(chars.map(c => [c.id, c])), [chars])
  const rows = useMemo(() => relations.filter(r => (r.relations || []).includes(relation || '')), [relations, relation])

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Relation</div>
        <h1 className="page-title">{relation}</h1>
        <p className="page-sub">共 {rows.length} 组人物关系 · <Link to="/tags" style={{ color: 'var(--accent)' }}>返回标签索引</Link></p>
      </div>
      {rows.length === 0 ? <div className="empty">暂无这类关系</div> : (
        <div className="rel-cards">
          {rows.map(r => {
            const a = byId.get(r.character_id)
            const b = byId.get(r.related_id)
            if (!a || !b) return null
            return (
              <div className="rel-card" key={`${r.character_id}-${r.related_id}`}
                onClick={() => navigate(`/relation-note/${r.character_id}/${r.related_id}`)}>
                <div className="rel-pair-avatars">
                  <Link to={`/character/${a.id}`} title={a.name} onClick={e => e.stopPropagation()}>
                    {a.image_url ? <img src={a.image_url} alt={a.name} />
                      : <span className="rel-avatar-ph">{a.name.slice(0, 1)}</span>}
                  </Link>
                  <span className="rel-pair-link">♡</span>
                  <Link to={`/character/${b.id}`} title={b.name} onClick={e => e.stopPropagation()}>
                    {b.image_url ? <img src={b.image_url} alt={b.name} />
                      : <span className="rel-avatar-ph">{b.name.slice(0, 1)}</span>}
                  </Link>
                </div>
                <div className="rel-pair-names">
                  <Link to={`/character/${a.id}`} onClick={e => e.stopPropagation()}>{a.name}</Link>
                  <span style={{ color: 'var(--ink-faint)' }}> / </span>
                  <Link to={`/character/${b.id}`} onClick={e => e.stopPropagation()}>{b.name}</Link>
                </div>
                <div className="rel-card-tags">
                  {(r.relations || []).map(t => (
                    <Link to={`/relation/${encodeURIComponent(t)}`}
                      onClick={e => e.stopPropagation()}
                      className={`rel-tag${t === relation ? ' hi' : ''}`} key={t}>{t}</Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
