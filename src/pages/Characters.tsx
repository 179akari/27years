import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchCharacters, fetchEntries, fetchSources, monthKey } from '../data'
import type { Character, Entry } from '../types'
import Pagination from '../components/Pagination'
import { EntrySearchResults, SearchBar } from '../components/EntrySearch'

const PAGE_SIZE = 20

export function Characters() {
  const [chars, setChars] = useState<Character[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')

  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchEntries().then(setEntries).catch(console.error)
  }, [])

  const kw = q.trim().toLowerCase()
  const shownChars = useMemo(() => kw
    ? chars.filter(c => [c.name, c.cognition].some(v => (v || '').toLowerCase().includes(kw)))
    : chars, [chars, kw])

  const pageCount = Math.ceil(shownChars.length / PAGE_SIZE)
  const safePage = Math.min(page, Math.max(1, pageCount))
  const pageChars = shownChars.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const changeQuery = (v: string) => { setQ(v); setPage(1) }

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">People</div>
        <h1 className="page-title">人物志</h1>
        <p className="page-sub">在书影与游戏里认识的角色，记下他们如何被我记得。</p>
      </div>

      <div className="toolbar reveal-1">
        <SearchBar value={q} onChange={changeQuery} placeholder="搜索人物，或直接搜索条目（含最下级）…" />
      </div>

      {kw && <EntrySearchResults entries={entries} keyword={q} allEntries={entries} />}

      <div className="section-head" style={{ marginTop: kw ? 30 : 0 }}>
        <h2>人物</h2>
        <span className="count">{shownChars.length} 位</span>
      </div>
      {shownChars.length === 0 ? <div className="empty">暂无匹配的人物</div> : (
        <div className="char-grid">
          {pageChars.map(c => (
            <Link className="char-card" to={`/character/${c.id}`} key={c.id}>
              {c.image_url
                ? <img className="char-photo" src={c.image_url} alt={c.name} loading="lazy" />
                : <div className="char-photo ph">{c.name.slice(0, 1)}</div>}
              <div className="char-name">{c.name}</div>
            </Link>
          ))}
        </div>
      )}
      <Pagination total={shownChars.length} page={safePage} pageSize={PAGE_SIZE} onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
    </>
  )
}

export function CharacterDetail() {
  const { id } = useParams<{ id: string }>()
  const [chars, setChars] = useState<Character[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [sources, setSources] = useState<{ character_id: string; entry_id: string }[]>([])
  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchEntries().then(setEntries).catch(console.error)
    fetchSources().then(setSources).catch(console.error)
  }, [])
  const c = chars.find(x => x.id === id)
  if (!c) return <div className="empty">人物不存在或尚未加载。</div>
  const srcEntries = entries.filter(e => sources.some(s => s.character_id === c.id && s.entry_id === e.id))
  return (
    <>
      <div className="breadcrumb"><Link to="/characters">人物志</Link><span>/</span>{c.name}</div>
      <div className="detail-grid">
        <div>
          {c.image_url ? <img className="detail-cover" src={c.image_url} alt={c.name} />
            : <div className="detail-cover ph">{c.name.slice(0, 1)}</div>}
        </div>
        <div>
          <div className="page-kicker">Character</div>
          <h1 className="detail-title">{c.name}</h1>
          {c.cognition && <div className="detail-note" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}>{c.cognition}</div>}
          <div style={{ marginTop: 28 }}>
            <div className="section-head"><h2>出处</h2><span className="count">{srcEntries.length} 部</span></div>
            {srcEntries.length === 0 ? <p className="page-sub">暂无关联出处</p> : (
              <ul className="top-list">
                {srcEntries.map(e => (
                  <li key={e.id}>
                    <Link to={`/item/${e.id}`}>{e.title}</Link>
                    <span style={{ color: 'var(--ink-faint)' }}>{monthKey(e)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
