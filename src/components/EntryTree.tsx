import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { TreeNode } from '../data'
import { formatDate } from '../data'
import { TYPE_LABEL } from '../types'

export default function EntryTree({ nodes }: { nodes: TreeNode[] }) {
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setOpen(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })
  const render = (list: TreeNode[], depth: number) => (
    <div className={depth === 0 ? '' : 'tree-children'}>
      {list.map(node => (
        <div className="tree-node" key={node.entry.id}>
          <div className="tree-item">
            <div className="tree-item-title">
              <Link to={`/item/${node.entry.id}`}>{node.entry.title}</Link>
              {node.children.length > 0 && (
                <button className="tree-toggle" onClick={() => toggle(node.entry.id)}>
                  {open.has(node.entry.id) ? '［收起］' : `［展开 ${node.children.length} 条］`}
                </button>
              )}
            </div>
            <div className="tree-item-meta">
              {TYPE_LABEL[node.entry.type]} · {formatDate(node.entry.finished_at || node.entry.started_at)}
              {node.entry.bvid && ` · ${node.entry.bvid}`}
            </div>
          </div>
          {node.children.length > 0 && open.has(node.entry.id) && render(node.children, depth + 1)}
        </div>
      ))}
    </div>
  )
  return <div>{render(nodes, 0)}</div>
}
