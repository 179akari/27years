import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { fetchCharacters, fetchEntries, fetchSources, fetchRelations, fetchSettings, monthKey } from '../data'
import type { Character, CharacterRelation, CharacterSource, Entry, SettingItem } from '../types'
import Pagination from '../components/Pagination'
import { EntrySearchResults, SearchBar } from '../components/EntrySearch'

const PAGE_SIZE = 20
const SOURCE_PAGE_SIZE = 10

const FOLDER_STYLES = [
  { tab: 'mint', washi: 'mint', rot: '-2.5deg' },
  { tab: 'pink', washi: 'pink', rot: '1.8deg' },
  { tab: 'butter', washi: 'mint', rot: '-1.5deg' },
  { tab: 'mint', washi: 'pink', rot: '2.2deg' },
  { tab: 'pink', washi: 'butter', rot: '-2deg' },
  { tab: 'butter', washi: 'mint', rot: '1.5deg' },
]

export function Characters() {
  const [chars, setChars] = useState<Character[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [sources, setSources] = useState<CharacterSource[]>([])
  const [settings, setSettings] = useState<SettingItem[]>([])
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [params, setParams] = useSearchParams()
  const col = params.get('col') === 'settings' ? 'settings' : 'chars'
  const switchCol = (c: 'chars' | 'settings') => setParams(c === 'settings' ? { col: 'settings' } : {}, { replace: true })

  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchEntries().then(setEntries).catch(console.error)
    fetchSources().then(setSources).catch(console.error)
    fetchSettings().then(setSettings).catch(console.error)
  }, [])

  const kw = q.trim().toLowerCase()
  const shownChars = useMemo(() => kw
    ? chars.filter(c => [c.name, c.cognition].some(v => (v || '').toLowerCase().includes(kw)))
    : chars, [chars, kw])

  const order = useMemo(() => new Map(chars.map((c, i) => [c.id, i])), [chars])
  const srcCount = useMemo(() => {
    const m = new Map<string, number>()
    sources.forEach(s => m.set(s.character_id, (m.get(s.character_id) || 0) + 1))
    return m
  }, [sources])

  const pageCount = Math.ceil(shownChars.length / PAGE_SIZE)
  const safePage = Math.min(page, Math.max(1, pageCount))
  const pageChars = shownChars.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const changeQuery = (v: string) => { setQ(v); setPage(1) }

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">People &amp; Settings</div>
        <h1 className="page-title">人物&amp;设定</h1>
        <p className="page-sub">在书影与游戏里认识的角色与设定，一只只收进牛皮纸档案袋里。</p>
        <span className="paperclip" aria-hidden="true" />
      </div>

      <div className="subtabs">
        <button type="button" className={`subtab${col === 'chars' ? ' on' : ''}`} onClick={() => switchCol('chars')}>人物志</button>
        <button type="button" className={`subtab${col === 'settings' ? ' on' : ''}`} onClick={() => switchCol('settings')}>设定志</button>
      </div>

      {col === 'chars' ? (
        <>
          <div className="toolbar reveal-1">
            <SearchBar value={q} onChange={changeQuery} placeholder="搜索人物，或直接搜索条目（含最下级）…" />
            <span className="count-pill">共 {shownChars.length} 份档案</span>
          </div>

          {kw && <EntrySearchResults entries={entries} keyword={q} allEntries={entries} />}

          <div className="section-head" style={{ marginTop: kw ? 30 : 0 }}>
            <h2>人物</h2>
            <span className="count">{shownChars.length} 位</span>
          </div>
          {shownChars.length === 0 ? <div className="empty">暂无匹配的人物</div> : (
            <div className="dossier-grid">
              {pageChars.map(c => {
                const idx = order.get(c.id) ?? 0
                const st = FOLDER_STYLES[idx % FOLDER_STYLES.length]
                return (
                  <Link className="folder" to={`/character/${c.id}`} key={c.id}
                    style={{ '--rot': st.rot } as React.CSSProperties}>
                    <div className="folder-tab"><span className="tab-pin" />{c.name}</div>
                    <div className="folder-body">
                      <span className={`washi ${st.washi} tl`} aria-hidden="true" />
                      <div className="folder-photo">
                        {c.image_url
                          ? <img src={c.image_url} alt={c.name} loading="lazy" />
                          : <div className="photo-ph">{c.name.slice(0, 1)}</div>}
                        <div className="photo-cap">{c.name}</div>
                      </div>
                      <div className="folder-meta">
                        <div className="folder-no">No. {String(idx + 1).padStart(3, '0')}
                          <small>出处 {srcCount.get(c.id) || 0} 部</small>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
          <Pagination total={shownChars.length} page={safePage} pageSize={PAGE_SIZE}
            onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
        </>
      ) : (
        <div className="dossier-grid">
          {settings.map((s, idx) => {
            const st = FOLDER_STYLES[idx % FOLDER_STYLES.length]
            return (
              <Link className="folder" to={`/setting/${s.id}`} key={s.id}
                style={{ '--rot': st.rot } as React.CSSProperties}>
                <div className="folder-tab"><span className="tab-pin" />{s.name}</div>
                <div className="folder-body">
                  <span className={`washi ${st.washi} tl`} aria-hidden="true" />
                  <div className="folder-photo">
                    <div className="photo-ph">{s.name.slice(0, 1)}</div>
                    <div className="photo-cap">{s.name}</div>
                  </div>
                  <div className="folder-meta">
                    <div className="folder-no">No. {String(idx + 1).padStart(3, '0')}
                      <small>{s.rows.length} 行 · {s.highlight_col >= 0 ? `圈画第 ${s.highlight_col + 1} 列` : '未设圈画列'}</small>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}

export function CharacterDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [chars, setChars] = useState<Character[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [sources, setSources] = useState<CharacterSource[]>([])
  const [relations, setRelations] = useState<CharacterRelation[]>([])
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchEntries().then(setEntries).catch(console.error)
    fetchSources().then(setSources).catch(console.error)
    fetchRelations().then(setRelations).catch(console.error)
  }, [])
  useEffect(() => { setPage(1) }, [id])

  const c = chars.find(x => x.id === id)
  if (!c) return <div className="empty">人物不存在或尚未加载。</div>

  const no = String(chars.findIndex(x => x.id === c.id) + 1).padStart(3, '0')
  const srcEntries = entries.filter(e =>
    sources.some(s => s.character_id === c.id && s.entry_id === e.id))
  const pageCount = Math.ceil(srcEntries.length / SOURCE_PAGE_SIZE)
  const safePage = Math.min(page, Math.max(1, pageCount))
  const pageSrc = srcEntries.slice((safePage - 1) * SOURCE_PAGE_SIZE, safePage * SOURCE_PAGE_SIZE)
  const relRows = relations.filter(r => r.character_id === c.id || r.related_id === c.id)
  const charById = new Map(chars.map(x => [x.id, x]))

  return (
    <>
      <div className="breadcrumb"><Link to="/characters">人物&amp;设定</Link><span>/</span>档案 No.{no}</div>
      <div className="dossier-open">
        <div className="open-tab">{c.name}</div>
        <span className="washi mint tr" aria-hidden="true" />
        <div className="open-grid">
          <div>
            <div className="polaroid">
              <span className="washi pink" aria-hidden="true" />
              {c.image_url
                ? <img src={c.image_url} alt={c.name} />
                : <div className="photo-ph">{c.name.slice(0, 1)}</div>}
              <div className="photo-cap">{c.name}</div>
            </div>
            <div className="file-tag">
              <div className="no">No. {no}</div>
              <div className="sub">人物档案</div>
            </div>
          </div>
          <div>
            <div className="info-card">
              <div className="info-head">
                <h2>{c.name}</h2>
                <div className="info-row">
                  <span><span className="info-label">档案</span> No. {no}</span>
                  <span><span className="info-label">出处</span> {srcEntries.length} 部</span>
                </div>
              </div>
              {c.cognition && <div className="note-paper">{c.cognition}</div>}
            </div>
            {relRows.length > 0 && (
              <div className="rel-section">
                <h3>人物关系</h3>
                <div className="rel-links">
                  {relRows.map(r => {
                    const otherId = r.character_id === c.id ? r.related_id : r.character_id
                    const other = charById.get(otherId)
                    if (!other) return null
                    return (
                      <div className="rel-link" key={`${r.character_id}-${r.related_id}`}
                        onClick={() => navigate(`/relation-note/${r.character_id}/${r.related_id}`)}>
                        <span className="rel-link-person">
                          {other.image_url
                            ? <img src={other.image_url} alt={other.name} />
                            : <span className="rel-avatar-ph">{other.name.slice(0, 1)}</span>}
                        </span>
                        <span className="nm">{other.name}</span>
                        <span className="tags">
                          {(r.relations || []).length
                            ? r.relations.map(t => (
                              <Link className="rel-tag" to={`/relation/${encodeURIComponent(t)}`}
                                onClick={e => e.stopPropagation()} key={t}>{t}</Link>
                            ))
                            : <span className="form-hint">未填写关系</span>}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="index-head"><h3>出处索引</h3><span className="count">{srcEntries.length} 条</span></div>
            {srcEntries.length === 0 ? <p className="page-sub">暂无关联出处</p> : (
              <div className="index-list">
                {pageSrc.map((e, i) => (
                  <Link className="index-card" to={`/item/${e.id}`} key={e.id}>
                    <span className="index-hole" aria-hidden="true" />
                    <span className="index-num">{String((safePage - 1) * SOURCE_PAGE_SIZE + i + 1).padStart(2, '0')}</span>
                    <span className="index-title">{e.title}</span>
                    <span className="index-date">{monthKey(e).replace('-', '.')}</span>
                    <span className="index-arrow">↗</span>
                  </Link>
                ))}
              </div>
            )}
            <Pagination total={srcEntries.length} page={safePage} pageSize={SOURCE_PAGE_SIZE}
              onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          </div>
        </div>
      </div>
    </>
  )
}
