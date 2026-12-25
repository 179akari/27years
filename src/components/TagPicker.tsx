import { useMemo, useState } from 'react'
import { entryTagStats, splitTags, tagToneClass } from '../data'
import type { TagStat, TagZone } from '../data'
import type { Entry } from '../types'

export { splitTags }

/** 分区标签选择：阅读 / 观影·其他 各自独立，固定高度可滚动，按使用数量分档配色 */
export default function TagPicker({
  value, onChange, entries, zone,
}: {
  value: string
  onChange: (v: string) => void
  entries: Entry[]
  zone: TagZone
}) {
  const [draft, setDraft] = useState('')
  const [added, setAdded] = useState<TagStat[]>([])

  const selected = useMemo(() => splitTags(value), [value])
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const history = useMemo(() => entryTagStats(entries), [entries])

  const list = useMemo(() => {
    const m = new Map<string, TagStat>()
    history.filter(h => h.zone === zone).forEach(h => m.set(h.tag, h))
    added.filter(h => h.zone === zone).forEach(h => { if (!m.has(h.tag)) m.set(h.tag, h) })
    selected.forEach(t => { if (!m.has(t)) m.set(t, { tag: t, count: 0, zone }) })
    return [...m.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  }, [history, added, zone, selected])

  const max = list[0]?.count || 1

  function toggle(tag: string) {
    onChange((selectedSet.has(tag) ? selected.filter(t => t !== tag) : [...selected, tag]).join(', '))
  }

  function addDraft() {
    const t = draft.trim()
    if (!t) return
    if (!list.some(h => h.tag === t)) setAdded(prev => [...prev, { tag: t, count: 0, zone }])
    if (!selectedSet.has(t)) onChange([...selected, t].join(', '))
    setDraft('')
  }

  return (
    <div className="tag-picker">
      <div className="tag-scroll">
        <div className="tag-wrap">
          {list.map(h => (
            <button type="button" key={h.tag}
              className={`tag-pill ${tagToneClass(h.count, max)}${selectedSet.has(h.tag) ? ' on' : ''}`}
              onClick={() => toggle(h.tag)}>
              {h.tag}
            </button>
          ))}
        </div>
      </div>
      <div className="tag-add">
        <input value={draft} onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addDraft() } }}
          placeholder="输入标签，回车加入" />
      </div>
    </div>
  )
}
