import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchEntries, fetchCharacters, fetchSources, fetchMoments, buildTree, formatDate, stars } from '../data'
import type { TreeNode } from '../data'
import type { Entry, Character, EntryMoment } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL, STATUS_LABEL } from '../types'
import { extractUrl } from '../supabase'
import Pagination from '../components/Pagination'

const PREVIEW_LIMIT = 3
const CHILD_PAGE_SIZE = 20

function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0)
}

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>()
  const [entries, setEntries] = useState<Entry[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [sources, setSources] = useState<{ character_id: string; entry_id: string }[]>([])
  const [moments, setMoments] = useState<EntryMoment[]>([])
  const [opened, setOpened] = useState(false)
  const [mode, setMode] = useState<'preview' | 'full'>('preview')
  const [childPage, setChildPage] = useState(1)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchCharacters().then(setCharacters).catch(console.error)
    fetchSources().then(setSources).catch(console.error)
    fetchMoments().then(setMoments).catch(console.error)
  }, [])
  useEffect(() => {
    setOpened(false)
    setMode('preview')
    setChildPage(1)
    setExpanded(new Set())
  }, [id])

  const entry = entries.find(e => e.id === id)
  const tree = useMemo(() => buildTree(entries), [entries])
  const nodeMap = useMemo(() => {
    const m = new Map<string, TreeNode>()
    const walk = (list: TreeNode[]) => list.forEach(n => { m.set(n.entry.id, n); walk(n.children) })
    walk(tree)
    return m
  }, [tree])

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
  const relatedChars = characters.filter(c =>
    sources.some(s => s.character_id === c.id && s.entry_id === entry.id))
  const myMoments = moments.filter(m => m.entry_id === entry.id)

  const directChildren = nodeMap.get(entry.id)?.children ?? []
  const childPages = Math.ceil(directChildren.length / CHILD_PAGE_SIZE)
  const safeChildPage = Math.min(childPage, Math.max(1, childPages))
  const full = mode === 'full'
  const childRows = full
    ? directChildren.slice((safeChildPage - 1) * CHILD_PAGE_SIZE, safeChildPage * CHILD_PAGE_SIZE)
    : directChildren.slice(0, PREVIEW_LIMIT)
  const totalDescendants = directChildren.reduce((sum, n) => sum + 1 + countDescendants(n), 0)

  const toggleNode = (key: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }
  const toggleMode = () => {
    setMode(m => m === 'preview' ? 'full' : 'preview')
    setChildPage(1)
    setExpanded(new Set())
  }

  const renderNode = (node: TreeNode, key: string, depth: number) => {
    const e = node.entry
    const kids = node.children
    const shownKids = kids.slice(0, PREVIEW_LIMIT)
    const rest = kids.length - shownKids.length
    const isOpen = expanded.has(key)
    const date = formatDate(e.finished_at || e.started_at)
    return (
      <div className="tnode" key={key}>
        <div className="trow">
          <Link className="trow-link" to={`/item/${e.id}`}>
            <span className="tnum">{depth > 0 ? '↳' : ''}</span>
            <div className="tmain">
              <div className="ttitle">{e.title}</div>
              <div className="tmeta">
                {TYPE_LABEL[e.type]}{e.subtype ? ` · ${SUBTYPE_LABEL[e.subtype]}` : ''}
                {date && ` · ${date}`}
                {e.bvid && ` · ${e.bvid}`}
              </div>
            </div>
            {kids.length > 0 && <span className="tbadge">{kids.length} 条下级</span>}
          </Link>
          {kids.length > 0 && (
            <button className="expand-btn" aria-expanded={isOpen} onClick={() => toggleNode(key)}>
              <i>▸</i>{isOpen ? '收起' : '展开下级'}
            </button>
          )}
        </div>
        {kids.length > 0 && isOpen && (
          <div className="tchildren open">
            {shownKids.map((c, i) => renderNode(c, `${key}-${i}`, depth + 1))}
            {rest > 0 && (
              <Link className="more-link" to={`/item/${e.id}`}>
                还有 {rest} 条 · 进入「{e.title}」详情看全部 ↗
              </Link>
            )}
          </div>
        )}
      </div>
    )
  }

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
            {extractUrl(entry.source_url) && <><dt>来源</dt><dd><a href={extractUrl(entry.source_url)!} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>打开原链接 ↗</a></dd></>}
            {entry.tags.length > 0 && <><dt>标签</dt><dd>{entry.tags.map(t => <Link className="entry-tag" to={`/tag/${encodeURIComponent(t)}`} key={t} style={{ marginRight: 6 }}>{t}</Link>)}</dd></>}
          </dl>

          {entry.note && <div className="detail-note">{entry.note}</div>}

          {myMoments.length > 0 && (
            <>
              <div className="section-head"><h2>精彩瞬间</h2></div>
              <table className="moment-view"><tbody>
                {myMoments.map(m => (
                  <tr key={m.id}>
                    <td><span className="m-mark">{m.mark}</span></td>
                    <td>{m.content}</td>
                  </tr>
                ))}
              </tbody></table>
            </>
          )}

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
        </div>
      </div>

      {directChildren.length > 0 && (
        <div className={`contents ${opened ? 'open' : ''}`} style={{ marginTop: 28 }}>
          <button className="contents-head" onClick={() => setOpened(v => !v)}>
            <h2>包含内容</h2>
            <span className="contents-meta">
              {directChildren.length} 条{totalDescendants > directChildren.length ? ` · 共 ${totalDescendants} 条下级` : ''} · 默认每级预览 3 条 · 全量 20 条/页
            </span>
            <span className="chev"><i>▸</i>{opened ? '收起' : '展开'}</span>
          </button>
          <div className="contents-body">
            {(full || directChildren.length > PREVIEW_LIMIT) && (
              <div className="mode-tip">
                <span>{full ? `全部 ${directChildren.length} 条 · 每页 ${CHILD_PAGE_SIZE} 条` : `预览前 ${PREVIEW_LIMIT} 条，可逐级点「展开下级」`}</span>
                <button className="mode-btn" onClick={toggleMode}>
                  {full ? '切回预览 3 条' : `查看全部 ${directChildren.length} 条 ↗`}
                </button>
              </div>
            )}
            {childRows.map(node => renderNode(node, `${full ? 'f' : 'p'}-${node.entry.id}`, 0))}
            {!full && directChildren.length > PREVIEW_LIMIT && (
              <button className="more-link" onClick={toggleMode}>
                还有 {directChildren.length - PREVIEW_LIMIT} 条 · 查看本页全部 {directChildren.length} 条 ↗
              </button>
            )}
            {full && childPages > 1 && (
              <Pagination total={directChildren.length} page={safeChildPage} pageSize={CHILD_PAGE_SIZE} onChange={p => { setChildPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
            )}
          </div>
        </div>
      )}
    </>
  )
}
