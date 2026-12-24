import { useEffect, useMemo, useRef, useState } from 'react'
import type { Character, RelationDraft } from '../types'
import { splitTags } from '../data'

const CHAR_LIMIT = 5

/** 人物关系编辑区：搜索站内人物（最多 5 位）+ 自定义/点选关系标签 + 关系阐释 */
export default function RelationPicker({
  characters, currentId, value, onChange, history, focusId,
}: {
  characters: Character[]
  currentId?: string
  value: Map<string, RelationDraft>
  onChange: (v: Map<string, RelationDraft>) => void
  history: string[]
  focusId?: string
}) {
  const [q, setQ] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const pairRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const hasFocus = !!(focusId && value.has(focusId))
  useEffect(() => {
    if (!focusId || !hasFocus) return
    const el = pairRefs.current[focusId]
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const ta = el.querySelector('textarea')
    const ft = ta ? window.setTimeout(() => ta.focus({ preventScroll: true }), 260) : undefined
    el.classList.add('focused')
    const ht = window.setTimeout(() => el.classList.remove('focused'), 2400)
    return () => { if (ft) window.clearTimeout(ft); window.clearTimeout(ht) }
  }, [focusId, hasFocus])
  const byId = useMemo(() => new Map(characters.map(c => [c.id, c])), [characters])
  const kw = q.trim().toLowerCase()
  const matched = useMemo(() => characters.filter(c =>
    c.id !== currentId && !value.has(c.id) && (!kw || c.name.toLowerCase().includes(kw))
  ), [characters, currentId, value, kw])
  const options = matched.slice(0, CHAR_LIMIT)
  const rows = Array.from(value.entries())

  function add(cid: string) {
    const next = new Map(value)
    next.set(cid, { tags: [], note: '' })
    onChange(next)
    setQ('')
  }

  function remove(cid: string) {
    const next = new Map(value)
    next.delete(cid)
    onChange(next)
  }

  function onInput(cid: string, raw: string) {
    setDrafts(d => ({ ...d, [cid]: raw }))
    const cur = value.get(cid) || { tags: [], note: '' }
    const next = new Map(value)
    next.set(cid, { ...cur, tags: splitTags(raw) })
    onChange(next)
  }

  function setTags(cid: string, tags: string[]) {
    setDrafts(d => ({ ...d, [cid]: tags.join(', ') }))
    const cur = value.get(cid) || { tags: [], note: '' }
    const next = new Map(value)
    next.set(cid, { ...cur, tags })
    onChange(next)
  }

  function toggleTag(cid: string, tag: string) {
    const cur = value.get(cid) || { tags: [], note: '' }
    setTags(cid, cur.tags.includes(tag) ? cur.tags.filter(t => t !== tag) : [...cur.tags, tag])
  }

  function onNote(cid: string, note: string) {
    const cur = value.get(cid) || { tags: [], note: '' }
    const next = new Map(value)
    next.set(cid, { ...cur, note })
    onChange(next)
  }

  return (
    <div className="rel-box">
      <div className="rel-box-title">
        <b>关系登记</b>
        <span className="form-hint">已登记 {rows.length} 位关联人物</span>
      </div>
      <div className="search-line">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="搜索已有人物姓名…" />
      </div>
      <div className="char-options">
        {characters.length === 0 && <span className="form-hint">暂无人物，请先添加人物。</span>}
        {characters.length > 0 && options.length === 0 && <span className="form-hint">没有匹配的人物</span>}
        {options.map(c => (
          <button type="button" className="char-opt" key={c.id} onClick={() => add(c.id)}>
            {c.image_url
              ? <img src={c.image_url} alt={c.name} />
              : <span className="char-opt-ph">{c.name.slice(0, 1)}</span>}
            {c.name}<span style={{ color: 'var(--pink-d)', marginLeft: 2 }}>+</span>
          </button>
        ))}
        {matched.length > CHAR_LIMIT && <span className="form-hint">仅显示前 5 位，输入关键词缩小范围</span>}
      </div>

      <div className="rel-pairs">
        {rows.length === 0 && <div className="empty">先在上方搜索并点选一位已有人物</div>}
        {rows.map(([cid, draft]) => {
          const c = byId.get(cid)
          if (!c) return null
          const tags = draft.tags || []
          return (
            <div className="rel-pair" key={cid} ref={el => { pairRefs.current[cid] = el }}>
              <div className="rel-pair-head">
                {c.image_url
                  ? <img src={c.image_url} alt={c.name} />
                  : <span className="rel-pair-ph">{c.name.slice(0, 1)}</span>}
                <span className="nm">{c.name}</span>
                <span className="hint">关系标签</span>
                <button type="button" className="del-btn" onClick={() => remove(cid)}>移除</button>
              </div>
              <div className="tag-picker">
                <input value={drafts[cid] ?? tags.join(', ')}
                  onChange={e => onInput(cid, e.target.value)}
                  placeholder="自定义关系，多个用逗号分隔，如：好友, 搭档" />
                <div className="tag-picker-head"><span className="form-hint">用过的关系 · 点选或取消</span></div>
                <div className="tag-suggest">
                  {history.length === 0
                    ? <span className="form-hint">还没有填过关系</span>
                    : history.map(t => (
                      <button type="button" key={t}
                        className={`tag-chip${tags.includes(t) ? ' on' : ''}`}
                        onClick={() => toggleTag(cid, t)}>{t}</button>
                    ))}
                </div>
              </div>
              <div className="rel-note-field">
                <label htmlFor={`rel-note-${cid}`}>关系阐释</label>
                <textarea id={`rel-note-${cid}`} value={draft.note || ''}
                  onChange={e => onNote(cid, e.target.value)}
                  placeholder="写下这段关系的来龙去脉、一起看过的场面、想记住的一句话…" />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
