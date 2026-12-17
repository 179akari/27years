import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, leafEntries } from '../data'
import type { Entry, EntryType, EntrySubtype } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL } from '../types'

const TITLES: Record<string, string> = {
  reading: '阅读',
  watching: '观影',
  other: '其他',
}

export default function Category({ type }: { type: EntryType }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [subtype, setSubtype] = useState<EntrySubtype | 'all'>('all')

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  const list = useMemo(() => leafEntries(entries).filter(e =>
    e.type === type && (subtype === 'all' || e.subtype === subtype)
  ), [entries, type, subtype])

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Catalog · {type.toUpperCase()}</div>
        <h1 className="page-title">{TITLES[type]}</h1>
        <p className="page-sub">共 {list.length} 条记录</p>
      </div>

      {type === 'other' && (
        <div className="toolbar">
          <div className="chip-row">
            {(['all', 'video', 'post', 'article'] as const).map(s => (
              <button key={s} className={`chip ${subtype === s ? 'on' : ''}`} onClick={() => setSubtype(s)}>
                {s === 'all' ? '全部' : SUBTYPE_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
      )}

      {list.length === 0 ? <div className="empty">暂无记录</div> : (
        <div className="grid-cards">
          {list.map(e => (
            <Link className="card" to={`/item/${e.id}`} key={e.id}>
              {e.cover_url
                ? <img className="card-cover" src={e.cover_url} alt={e.title} loading="lazy" />
                : <div className="card-cover ph">{e.title.slice(0, 1)}</div>}
              <div className="card-body">
                <div className="card-title">{e.title}</div>
                <div className="card-sub">
                  {e.creator || TYPE_LABEL[e.type]}
                  {e.subtype ? ` · ${SUBTYPE_LABEL[e.subtype]}` : ''}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
