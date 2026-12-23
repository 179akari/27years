import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { buildTree, fetchEntries, formatDate } from '../data'
import type { TreeNode } from '../data'
import type { Entry, EntryType, EntrySubtype } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL } from '../types'
import Pagination from '../components/Pagination'
import EntryTree from '../components/EntryTree'
import { EntrySearchResults, SearchBar } from '../components/EntrySearch'

const PAGE_SIZE = 20

const TITLES: Record<string, string> = {
  reading: '阅读',
  watching: '观影',
  other: '其他',
}
const EN: Record<string, string> = {
  reading: 'Reading',
  watching: 'Watching',
  other: 'Others',
}

/** 统计一个节点的全部后代数量（递归） */
function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0)
}

export default function Category({ type }: { type: EntryType }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [subtype, setSubtype] = useState<EntrySubtype | 'all'>('all')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  // 只显示第一层（顶层）记录；每层预览最多 3 条，更多点进详情
  const roots = useMemo(() => buildTree(entries).filter(n =>
    n.entry.type === type && (subtype === 'all' || n.entry.subtype === subtype)
  ), [entries, type, subtype])

  const totalChildren = roots.reduce((sum, n) => sum + countDescendants(n), 0)

  const pageCount = Math.ceil(roots.length / PAGE_SIZE)
  const safePage = Math.min(page, Math.max(1, pageCount))
  const pageRows = roots.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const changeSubtype = (s: EntrySubtype | 'all') => { setSubtype(s); setPage(1) }
  const changeQuery = (v: string) => { setQ(v); setPage(1) }
  const searching = !!q.trim()

  return (
    <>
      <div className="page-head reveal">
        <div className="page-kicker">Catalog · {EN[type]}</div>
        <h1 className="page-title">{TITLES[type]}</h1>
        <p className="page-sub">
          共 {roots.length} 组记录{totalChildren > 0 ? `，含 ${totalChildren} 条下级内容` : ''} · 每层预览 3 条，更多请点进详情
        </p>
      </div>

      <div className="toolbar reveal-1">
        <SearchBar value={q} onChange={changeQuery} />
        {type === 'other' && (
          <div className="chip-row">
            {(['all', 'video', 'post', 'article'] as const).map(s => (
              <button key={s} className={`chip ${subtype === s ? 'on' : ''}`} onClick={() => changeSubtype(s)}>
                {s === 'all' ? '全部' : SUBTYPE_LABEL[s]}
              </button>
            ))}
          </div>
        )}
      </div>

      {searching ? (
        <EntrySearchResults entries={entries} keyword={q} allEntries={entries} />
      ) : roots.length === 0 ? (
        <div className="empty">暂无记录</div>
      ) : (
        <div className="catalog">
          {pageRows.map((node, i) => {
            const e = node.entry
            const childCount = countDescendants(node)
            const date = formatDate(e.finished_at || e.started_at)
            const no = (safePage - 1) * PAGE_SIZE + i + 1
            return (
              <div className="catalog-card" key={e.id}>
                <Link className="catalog-row" to={`/item/${e.id}`}>
                  <span className="catalog-no">{String(no).padStart(2, '0')}</span>
                  {e.cover_url
                    ? <img className="catalog-thumb" src={e.cover_url} alt={e.title} loading="lazy" />
                    : <div className="catalog-thumb ph">{e.title.slice(0, 1)}</div>}
                  <div className="catalog-main">
                    <div className="catalog-title">{e.title}</div>
                    <div className="catalog-meta">
                      <span>{e.creator || TYPE_LABEL[e.type]}</span>
                      {e.subtype && <span>{SUBTYPE_LABEL[e.subtype]}</span>}
                      {date && <span>{date}</span>}
                    </div>
                  </div>
                  {childCount > 0
                    ? <span className="catalog-badge">含 {childCount} 条</span>
                    : <span className="catalog-count">{TYPE_LABEL[e.type]}</span>}
                </Link>
                {node.children.length > 0 && (
                  <div className="catalog-preview">
                    <EntryTree nodes={node.children} limit={3} moreTo={`/item/${e.id}`} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      {!searching && <Pagination total={roots.length} page={safePage} pageSize={PAGE_SIZE} onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />}
    </>
  )
}
