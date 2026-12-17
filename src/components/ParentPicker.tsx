import { useEffect, useMemo, useRef, useState } from 'react'
import type { Entry } from '../types'
import { TYPE_LABEL } from '../types'

interface Props {
  value: string | null
  onChange: (id: string | null) => void
  entries: Entry[]
  selfId?: string
}

/** 可搜索的上级记录选择器：输入关键词过滤，排除自身及其后代以防成环 */
export default function ParentPicker({ value, onChange, entries, selfId }: Props) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  // 自身 + 全部后代不可作为上级，避免形成环
  const excluded = useMemo(() => {
    const set = new Set<string>()
    if (!selfId) return set
    set.add(selfId)
    const addDescendants = (pid: string) => {
      entries.filter(e => e.parent_id === pid).forEach(child => {
        if (!set.has(child.id)) {
          set.add(child.id)
          addDescendants(child.id)
        }
      })
    }
    addDescendants(selfId)
    return set
  }, [entries, selfId])

  const candidates = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return entries
      .filter(e => !excluded.has(e.id))
      .filter(e => !kw || [e.title, e.creator, ...(e.tags || [])]
        .some(v => (v || '').toLowerCase().includes(kw)))
      .sort((a, b) => (b.finished_at || b.created_at || '')
        .localeCompare(a.finished_at || a.created_at || ''))
      .slice(0, 60)
  }, [entries, excluded, q])

  const selected = entries.find(e => e.id === value)
  const pathOf = (e: Entry): string => {
    const names: string[] = []
    let cur = e
    const seen = new Set<string>()
    while (cur.parent_id && !seen.has(cur.parent_id)) {
      seen.add(cur.parent_id)
      const p = entries.find(x => x.id === cur.parent_id)
      if (!p) break
      names.unshift(p.title)
      cur = p
    }
    return names.length ? names.join(' / ') + ' / ' : ''
  }

  const pick = (id: string | null) => {
    onChange(id)
    setOpen(false)
    setQ('')
  }

  return (
    <div className="parent-picker" ref={boxRef}>
      <button type="button" className="pp-control" onClick={() => setOpen(o => !o)}>
        {selected ? selected.title : '（顶层记录 · 无上级）'}
        <span className="pp-caret">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="pp-panel">
          <input
            autoFocus
            className="pp-search"
            placeholder="输入标题 / 创作者 / 标签搜索…"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <div className="pp-options">
            <button type="button" className={`pp-option ${!value ? 'on' : ''}`} onClick={() => pick(null)}>
              <span className="pp-title">（顶层记录 · 无上级）</span>
            </button>
            {candidates.map(e => (
              <button type="button" key={e.id}
                className={`pp-option ${value === e.id ? 'on' : ''}`}
                onClick={() => pick(e.id)}>
                <span className="pp-title">{pathOf(e)}{e.title}</span>
                <span className="pp-meta">{TYPE_LABEL[e.type]}{e.creator ? ` · ${e.creator}` : ''}</span>
              </button>
            ))}
            {candidates.length === 0 && <div className="pp-empty">没有匹配的记录</div>}
          </div>
        </div>
      )}
      {selected && <span className="form-hint">当前上级：{selected.title}（点上方框更换，或选顶层清除）</span>}
    </div>
  )
}
