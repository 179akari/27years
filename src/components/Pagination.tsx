import { useMemo } from 'react'

type Props = {
  total: number
  page: number
  pageSize: number
  onChange: (page: number) => void
}

/** 手帐风分页控件：上一页 / 页码 / 下一页 + 区间提示 */
export default function Pagination({ total, page, pageSize, onChange }: Props) {
  const pages = Math.ceil(total / pageSize)
  const nums = useMemo(() => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1) as (number | '…')[]
    const set = new Set<number>([1, pages, page - 1, page, page + 1])
    const arr = Array.from(set).filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)
    const out: (number | '…')[] = []
    arr.forEach((n, i) => {
      if (i > 0 && n - arr[i - 1] > 1) out.push('…')
      out.push(n)
    })
    return out
  }, [pages, page])

  if (pages <= 1) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className="pagination">
      <button className="pg-btn" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ 上一页</button>
      <div className="pg-nums">
        {nums.map((n, i) => n === '…'
          ? <span className="pg-ellipsis" key={`e${i}`}>…</span>
          : <button key={n} className={`pg-num ${n === page ? 'on' : ''}`} onClick={() => onChange(n as number)}>{n}</button>
        )}
      </div>
      <button className="pg-btn" disabled={page >= pages} onClick={() => onChange(page + 1)}>下一页 ›</button>
      <span className="pg-info">{from}–{to} / 共 {total} 条</span>
    </div>
  )
}
