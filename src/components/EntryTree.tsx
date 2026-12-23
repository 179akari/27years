import { Link } from 'react-router-dom'
import type { TreeNode } from '../data'
import { formatDate } from '../data'
import { TYPE_LABEL } from '../types'

/** 每级最多展示 limit 条（默认 3），超出部分通过「查看详情」进入对应条目页 */
export default function EntryTree({ nodes, limit = 3, moreTo }: {
  nodes: TreeNode[]
  limit?: number
  moreTo?: string
}) {
  const render = (list: TreeNode[], depth: number, parentTo?: string) => {
    const shown = list.slice(0, limit)
    const rest = list.length - shown.length
    return (
      <div className={depth === 0 ? '' : 'tree-children'}>
        {shown.map(node => (
          <div className="tree-node" key={node.entry.id}>
            <div className="tree-item">
              <div className="tree-item-title">
                <Link to={`/item/${node.entry.id}`}>{node.entry.title}</Link>
                {node.children.length > limit && (
                  <span className="tree-sub-count">· {node.children.length} 条下级</span>
                )}
              </div>
              <div className="tree-item-meta">
                {TYPE_LABEL[node.entry.type]} · {formatDate(node.entry.finished_at || node.entry.started_at)}
                {node.entry.bvid && ` · ${node.entry.bvid}`}
              </div>
            </div>
            {node.children.length > 0 && render(node.children, depth + 1, `/item/${node.entry.id}`)}
          </div>
        ))}
        {rest > 0 && parentTo && (
          <Link className="tree-more" to={parentTo}>还有 {rest} 条 · 查看详情 ↗</Link>
        )}
      </div>
    )
  }
  return <div>{render(nodes, 0, moreTo)}</div>
}
