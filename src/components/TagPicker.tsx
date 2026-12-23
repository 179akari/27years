import { useMemo, useState } from 'react'
import type { Entry } from '../types'

export function splitTags(text: string): string[] {
  return Array.from(new Set(text.split(/[,，]/).map(t => t.trim()).filter(Boolean)))
}

export default function TagPicker({
  value, onChange, entries,
}: { value: string; onChange: (v: string) => void; entries: Entry[] }) {
  const [filter, setFilter] = useState('')
  const [showAll, setShowAll] = useState(false)

  /** 汇总全站历史标签：按使用次数降序、最近使用时间降序 */
  const history = useMemo(() => {
    const stat = new Map<string, { count: number; recent: string }>()
    for (const e of entries) {
      const d = e.finished_at || e.started_at || e.created_at || ''
      for (const raw of e.tags || []) {
        const t = raw.trim()
        if (!t) continue
        const cur = stat.get(t)
        if (cur) {
          cur.count += 1
          if (d > cur.recent) cur.recent = d
        } else {
          stat.set(t, { count: 1, recent: d })
        }
      }
    }
    return [...stat.entries()]
      .map(([tag, s]) => ({ tag, ...s }))
      .sort((a, b) => b.count - a.count || b.recent.localeCompare(a.recent) || a.tag.localeCompare(b.tag))
  }, [entries])

  const selected = useMemo(() => splitTags(value), [value])
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const filtered = useMemo(() => {
    const kw = filter.trim().toLowerCase()
    return kw ? history.filter(h => h.tag.toLowerCase().includes(kw)) : history
  }, [history, filter])

  const visible = showAll || filter.trim() ? filtered : filtered.slice(0, 18)

  function toggle(tag: string) {
    const next = selectedSet.has(tag)
      ? selected.filter(t => t !== tag)
      : [...selected, tag]
    onChange(next.join(', '))
  }

  return (
    <div className="tag-picker">
      <input value={value} onChange={e => onChange(e.target.value)}
        placeholder="游戏, 剧情, 年度精选（逗号分隔，也可直接输入新标签）" />
      {history.length > 0 ? (
        <>
          <div className="tag-picker-head">
            <span className="form-hint">用过的标签 · 点选或取消（共 {history.length} 个）</span>
            {history.length > 12 && (
              <input className="tag-picker-filter" value={filter}
                onChange={e => setFilter(e.target.value)} placeholder="筛选标签…" />
            )}
          </div>
          <div className="tag-suggest">
            {visible.length === 0 && <span className="form-hint">没有匹配的标签，可直接在上方输入</span>}
            {visible.map(h => (
              <button type="button" key={h.tag}
                className={`tag-chip${selectedSet.has(h.tag) ? ' on' : ''}`}
                onClick={() => toggle(h.tag)}
                title={selectedSet.has(h.tag) ? '点击取消' : '点击添加'}>
                {h.tag}<span className="tag-chip-count">{h.count}</span>
              </button>
            ))}
          </div>
          {!filter.trim() && filtered.length > 18 && (
            <button type="button" className="tag-picker-more" onClick={() => setShowAll(v => !v)}>
              {showAll ? '收起' : `展开全部 ${filtered.length} 个标签`}
            </button>
          )}
        </>
      ) : (
        <span className="form-hint">还没有用过的标签，直接在上方输入即可（逗号分隔）</span>
      )}
    </div>
  )
}
