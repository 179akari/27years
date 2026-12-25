import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { fetchEntries, fetchCharacters, fetchSettings, formatDate } from '../data'
import type { Entry, Character, SettingItem } from '../types'
import { TYPE_LABEL, SUBTYPE_LABEL } from '../types'
import EntryForm from '../components/EntryForm'
import CharacterForm from '../components/CharacterForm'
import SettingForm from '../components/SettingForm'
import Pagination from '../components/Pagination'
import { SearchBar } from '../components/EntrySearch'

type Tab = 'entries' | 'characters' | 'settings'
const PAGE_SIZE = 20
const TAB_LABEL: Record<Tab, string> = { entries: '条目', characters: '人物', settings: '设定' }

export default function Admin() {
  const nav = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const deepEdit = params.get('edit')
  const deepKind: Tab | null = deepEdit === 'character' ? 'characters' : deepEdit === 'setting' ? 'settings' : null
  const deepId = params.get('id') || undefined
  const focusId = params.get('focus') || undefined
  const [user, setUser] = useState<boolean | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [chars, setChars] = useState<Character[]>([])
  const [settings, setSettings] = useState<SettingItem[]>([])
  const [editing, setEditing] = useState<{ kind: Tab; id?: string } | null>(
    deepKind ? { kind: deepKind, id: deepId } : null
  )
  const [tab, setTab] = useState<Tab>(deepKind || 'entries')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const reload = () => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchCharacters().then(setChars).catch(console.error)
    fetchSettings().then(setSettings).catch(console.error)
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) nav('/login?next=' + encodeURIComponent(location.pathname + location.search))
      else { setUser(true); reload() }
    })
  }, [])

  function finishEdit() {
    setEditing(null)
    if (params.has('edit')) nav('/admin', { replace: true })
  }

  async function logout() { await supabase.auth.signOut(); nav('/login') }
  async function remove(kind: Tab, id: string) {
    if (!confirm('确认删除？此操作不可撤销。')) return
    const table = kind === 'entries' ? 'entries' : kind === 'characters' ? 'characters' : 'settings'
    await supabase.from(table).delete().eq('id', id)
    reload()
  }

  const kw = q.trim().toLowerCase()
  const byId = useMemo(() => new Map(entries.map(e => [e.id, e])), [entries])
  const filteredEntries = useMemo(() => {
    if (!kw) return entries
    return entries.filter(e => {
      const parent = e.parent_id ? byId.get(e.parent_id)?.title || '' : ''
      return [e.title, e.creator, e.note, e.bvid, parent, ...(e.tags || [])]
        .some(v => (v || '').toLowerCase().includes(kw))
    })
  }, [entries, kw, byId])

  const filteredChars = useMemo(() => kw
    ? chars.filter(c => [c.name, c.cognition].some(v => (v || '').toLowerCase().includes(kw)))
    : chars, [chars, kw])

  const filteredSettings = useMemo(() => kw
    ? settings.filter(s => s.name.toLowerCase().includes(kw))
    : settings, [settings, kw])

  const total = tab === 'entries' ? filteredEntries.length : tab === 'characters' ? filteredChars.length : filteredSettings.length
  const pageCount = Math.ceil(total / PAGE_SIZE)
  const safePage = Math.min(page, Math.max(1, pageCount))
  const changeQuery = (v: string) => { setQ(v); setPage(1) }
  const changeTab = (t: Tab) => { setTab(t); setQ(''); setPage(1) }

  if (user === null) return <div className="empty">检查登录状态…</div>

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Private · Admin</div>
        <h1 className="page-title">内容管理</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
          <button className="btn btn-sm" onClick={() => setEditing({ kind: tab })}>+ 新增{TAB_LABEL[tab]}</button>
          <button className="btn btn-ghost btn-sm" onClick={logout}>退出登录</button>
        </div>
      </div>

      {editing ? (
        <>
          <div className="section-head">
            <h2>{editing.id ? '编辑' : '新增'}{TAB_LABEL[editing.kind]}</h2>
          </div>
          {editing.kind === 'entries'
            ? <EntryForm id={editing.id} onDone={() => { setEditing(null); reload() }} />
            : editing.kind === 'characters'
              ? <CharacterForm id={editing.id} focusId={focusId} onDone={() => { finishEdit(); reload() }} />
              : <SettingForm id={editing.id} onDone={() => { finishEdit(); reload() }} />}
        </>
      ) : (
        <>
          <div className="chip-row" style={{ marginBottom: 16 }}>
            <button className={`chip ${tab === 'entries' ? 'on' : ''}`} onClick={() => changeTab('entries')}>条目（{entries.length}）</button>
            <button className={`chip ${tab === 'characters' ? 'on' : ''}`} onClick={() => changeTab('characters')}>人物（{chars.length}）</button>
            <button className={`chip ${tab === 'settings' ? 'on' : ''}`} onClick={() => changeTab('settings')}>设定志（{settings.length}）</button>
          </div>
          <div className="toolbar reveal-1">
            <SearchBar
              value={q}
              onChange={changeQuery}
              placeholder={tab === 'entries'
                ? '搜索所有层级条目（标题 / 创作者 / 笔记 / 标签 / 上级）…'
                : tab === 'characters' ? '搜索人物（姓名 / 认知）…' : '搜索设定名称…'}
            />
          </div>
          {tab === 'entries' ? (
            <table className="admin-table">
              <thead><tr><th>标题</th><th>类型</th><th>状态</th><th>日期</th><th>上级记录</th><th>操作</th></tr></thead>
              <tbody>
                {filteredEntries.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map(e => (
                  <tr key={e.id}>
                    <td><Link to={`/item/${e.id}`}>{e.title}</Link></td>
                    <td>{TYPE_LABEL[e.type]}{e.subtype ? ` · ${SUBTYPE_LABEL[e.subtype]}` : ''}</td>
                    <td>{e.status}</td>
                    <td>{formatDate(e.finished_at || e.started_at)}</td>
                    <td>{e.parent_id ? (byId.get(e.parent_id)?.title || '—') : '—'}</td>
                    <td>
                      <div className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ kind: 'entries', id: e.id })}>编辑</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove('entries', e.id)}>删除</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === 'characters' ? (
            <table className="admin-table">
              <thead><tr><th>姓名</th><th>认知</th><th>图片</th><th>操作</th></tr></thead>
              <tbody>
                {filteredChars.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map(c => (
                  <tr key={c.id}>
                    <td><Link to={`/character/${c.id}`}>{c.name}</Link></td>
                    <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.cognition || '—'}</td>
                    <td>{c.image_url ? '有' : '无'}</td>
                    <td>
                      <div className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ kind: 'characters', id: c.id })}>编辑</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove('characters', c.id)}>删除</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="admin-table">
              <thead><tr><th>设定名称</th><th>内容</th><th>圈画列</th><th>操作</th></tr></thead>
              <tbody>
                {filteredSettings.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map(s => (
                  <tr key={s.id}>
                    <td><Link to={`/setting/${s.id}`}>{s.name}</Link></td>
                    <td>{s.rows.length} 行</td>
                    <td>{s.highlight_col >= 0 ? `第 ${s.highlight_col + 1} 列` : '—'}</td>
                    <td>
                      <div className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ kind: 'settings', id: s.id })}>编辑</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove('settings', s.id)}>删除</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {total === 0 && <div className="empty">没有找到匹配的内容</div>}
          <Pagination total={total} page={safePage} pageSize={PAGE_SIZE} onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
        </>
      )}
    </>
  )
}
