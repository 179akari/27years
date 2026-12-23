import { useEffect, useMemo, useState } from 'react'
import { fetchCharacters } from '../data'
import type { Character } from '../types'
import { SearchBar } from './EntrySearch'

const MAX_RESULTS = 20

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
  const selectedChars = useMemo(
    () => [...selected].map(id => chars.find(c => c.id === id)).filter((c): c is Character => !!c),
    [chars, selected]
  )
  const matched = useMemo(() => {
    if (!kw) return []
    return chars.filter(c =>
      (c.name || '').toLowerCase().includes(kw) || (c.cognition || '').toLowerCase().includes(kw))
  }, [chars, kw])
  const rows = kw ? matched.slice(0, MAX_RESULTS) : selectedChars

  return (
    <div className="character-picker">
      <SearchBar value={q} onChange={setQ} placeholder="输入人名关键词搜索关联人物…" />
      <span className="form-hint">
        {kw
          ? `在全部 ${chars.length} 位人物中命中 ${matched.length} 位${matched.length > MAX_RESULTS ? `，显示前 ${MAX_RESULTS} 位` : ''}`
          : `已选 ${selectedChars.length} 位${selectedChars.length ? '，可取消勾选' : ''}；搜索人名后勾选`}
      </span>
      {(kw || selectedChars.length > 0) && (
        <div className="source-checks">
          {chars.length === 0 && <span className="form-hint">暂无人物，请先到人物志添加。</span>}
          {kw && matched.length === 0 && <span className="form-hint">没有找到匹配的人物</span>}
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
      )}
    </div>
  )
}
