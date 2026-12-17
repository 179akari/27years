import { Link } from 'react-router-dom'
import type { Entry } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL, STATUS_LABEL } from '../types'
import { formatDate, stars } from '../data'

export function Cover({ url, title }: { url: string | null; title: string }) {
  if (url) return <img className="entry-cover" src={url} alt={title} loading="lazy" />
  return <div className="entry-cover ph">{title.slice(0, 1)}</div>
}

export default function EntryCard({ entry, code }: { entry: Entry; code?: string }) {
  const typeText = entry.subtype
    ? `${TYPE_LABEL[entry.type]} · ${SUBTYPE_LABEL[entry.subtype]}`
    : TYPE_LABEL[entry.type]
  return (
    <article className="entry-row">
      <Link to={`/item/${entry.id}`}><Cover url={entry.cover_url} title={entry.title} /></Link>
      <div className="entry-main">
        <div className="entry-meta-top">
          <span className="type-tag">{typeText}</span>
          <span>{code ?? formatDate(entry.finished_at || entry.started_at)}</span>
          <span>{STATUS_LABEL[entry.status]}</span>
          {entry.rating != null && <span className="stars">{stars(entry.rating)}</span>}
          {code && <span className="entry-code">{formatDate(entry.finished_at || entry.started_at)}</span>}
        </div>
        <div className="entry-title"><Link to={`/item/${entry.id}`}>{entry.title}</Link></div>
        {entry.creator && <div className="entry-creator">{entry.creator}</div>}
        {entry.note && <div className="entry-note">{entry.note.length > 120 ? entry.note.slice(0, 120) + '…' : entry.note}</div>}
        {entry.tags.length > 0 && (
          <div className="entry-tags">
            {entry.tags.map(t => <Link key={t} className="entry-tag" to={`/tag/${encodeURIComponent(t)}`}>#{t}</Link>)}
          </div>
        )}
      </div>
    </article>
  )
}
