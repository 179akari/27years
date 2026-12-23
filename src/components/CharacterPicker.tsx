import { useEffect, useMemo, useState } from 'react'
import { fetchCharacters } from '../data'
import type { Character } from '../types'
import { SearchBar } from './EntrySearch'

const RECENT_LIMIT = 6

export default function CharacterPicker({
  selected, onChange,
}: { selected: Set<string>; onChange: (v: Set<string>) => void }) {
  const [chars, setChars] = useState<Character[]>([])
  const [q, setQ] = useState('')

  useEffect(() => { fetchCharacters().then(setChars).catch(console.error) }, [])

  function toggle(cid: string) {
    const next = new Set(selected)
    next.has(cid) ? next.delete(cid) : next.add(cid)
    onChange(next)
  }

  const kw = q.trim().toLowerCase()
  const rows = useMemo(() => {
    if (kw) return chars.filter(c =>
      (c.name || '').toLowerCase().includes(kw) || (c.cognition || '').toLowerCase().includes(kw))
    const recent = [...chars].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, RECENT_LIMIT)
    const ids = new Set(recent.map(c => c.id))
    const extra = [...selected].map(id => chars.find(c => c.id === id)).filter((c): c is Character => !!c && !ids.has(c.id))
    return [...recent, ...extra]
  }, [chars, kw, selected])

  return (
    <div className="character-picker">
      <SearchBar value={q} onChange={setQ} placeholder="搜索人名关键词…" />
      <span className="form-hint">
        {kw
          ? `在全部 ${chars.length} 位人物中命中 ${rows.length} 位`
          : `默认显示最近 ${RECENT_LIMIT} 位及已选人物（已选 ${selected.size} 位），可搜索全部`}
      </span>
      <div className="source-checks">
        {chars.length === 0 && <span className="form-hint">暂无人物，请先到人物志添加。</span>}
        {chars.length > 0 && rows.length === 0 && <span className="form-hint">没有找到匹配的人物</span>}
        {rows.map(c => (
          <label className="source-check" key={c.id}>
            <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
            {c.image_url
              ? <img className="char-mini" src={c.image_url} alt={c.name} />
              : <span className="char-mini ph">{c.name.slice(0, 1)}</span>}
            <span className="source-check-main">
              <span className="source-check-title">{c.name}</span>
              {c.cognition && <span className="source-check-path">{c.cognition.slice(0, 36)}</span>}
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}
