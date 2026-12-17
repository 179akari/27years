import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, buildTree } from '../data'
import type { TreeNode } from '../data'
import type { Entry, EntryType, EntrySubtype } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL } from '../types'

const TITLES: Record<string, string> = {
  reading: '阅读',
  watching: '观影',
  other: '其他',
}

/** 统计一个节点的全部后代数量（递归） */
function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0)
}

export default function Category({ type }: { type: EntryType }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [subtype, setSubtype] = useState<EntrySubtype | 'all'>('all')

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  // 只显示第一层（顶层）记录；点进详情再看包含的下级内容
  const roots = useMemo(() => buildTree(entries).filter(n =>
    n.entry.type === type && (subtype === 'all' || n.entry.subtype === subtype)
  ), [entries, type, subtype])

  const totalChildren = roots.reduce((sum, n) => sum + countDescendants(n), 0)

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Catalog · {type.toUpperCase()}</div>
        <h1 className="page-title">{TITLES[type]}</h1>
        <p className="page-sub">
          共 {roots.length} 组记录{totalChildren > 0 ? `，含 ${totalChildren} 条下级内容` : ''} · 点击系列查看包含的内容
        </p>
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

      {roots.length === 0 ? <div className="empty">暂无记录</div> : (
        <div className="grid-cards">
          {roots.map(node => {
            const e = node.entry
            const childCount = countDescendants(node)
            return (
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
                  {childCount > 0 && <div className="card-badge">含 {childCount} 条</div>}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
