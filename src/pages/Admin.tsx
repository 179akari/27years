import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { fetchEntries, fetchCharacters } from '../data'
import type { Entry, Character } from '../types'
import { TYPE_LABEL } from '../types'
import EntryForm from '../components/EntryForm'
import CharacterForm from '../components/CharacterForm'
import { formatDate } from '../data'

type Tab = 'entries' | 'characters'

export default function Admin() {
  const [user, setUser] = useState<boolean | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [chars, setChars] = useState<Character[]>([])
  const [editing, setEditing] = useState<{ kind: Tab; id?: string } | null>(null)
  const [tab, setTab] = useState<Tab>('entries')
  const nav = useNavigate()

  const reload = () => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchCharacters().then(setChars).catch(console.error)
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) nav('/login')
      else { setUser(true); reload() }
    })
  }, [])

  async function logout() { await supabase.auth.signOut(); nav('/login') }
  async function remove(kind: Tab, id: string) {
    if (!confirm('确认删除？此操作不可撤销。')) return
    const table = kind === 'entries' ? 'entries' : 'characters'
    await supabase.from(table).delete().eq('id', id)
    reload()
  }

  if (user === null) return <div className="empty">检查登录状态…</div>

  return (
    <>
      <div className="page-head">
        <div className="page-kicker">Private · Admin</div>
        <h1 className="page-title">内容管理</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
          <button className="btn btn-sm" onClick={() => setEditing({ kind: tab })}>+ 新增{tab === 'entries' ? '条目' : '人物'}</button>
          <button className="btn btn-ghost btn-sm" onClick={logout}>退出登录</button>
        </div>
      </div>

      {editing ? (
        <>
          <div className="section-head">
            <h2>{editing.id ? '编辑' : '新增'}{editing.kind === 'entries' ? '条目' : '人物'}</h2>
          </div>
          {editing.kind === 'entries'
            ? <EntryForm id={editing.id} onDone={() => { setEditing(null); reload() }} />
            : <CharacterForm id={editing.id} onDone={() => { setEditing(null); reload() }} />}
        </>
      ) : (
        <>
          <div className="chip-row" style={{ marginBottom: 20 }}>
            <button className={`chip ${tab === 'entries' ? 'on' : ''}`} onClick={() => setTab('entries')}>条目（{entries.length}）</button>
            <button className={`chip ${tab === 'characters' ? 'on' : ''}`} onClick={() => setTab('characters')}>人物（{chars.length}）</button>
          </div>
          {tab === 'entries' ? (
            <table className="admin-table">
              <thead><tr><th>标题</th><th>类型</th><th>状态</th><th>日期</th><th>上级记录</th><th>操作</th></tr></thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td><Link to={`/item/${e.id}`}>{e.title}</Link></td>
                    <td>{TYPE_LABEL[e.type]}{e.subtype ? ` · ${e.subtype}` : ''}</td>
                    <td>{e.status}</td>
                    <td>{formatDate(e.finished_at || e.started_at)}</td>
                    <td>{e.parent_id ? (entries.find(p => p.id === e.parent_id)?.title || '—') : '—'}</td>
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
          ) : (
            <table className="admin-table">
              <thead><tr><th>姓名</th><th>认知</th><th>图片</th><th>操作</th></tr></thead>
              <tbody>
                {chars.map(c => (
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
          )}
        </>
      )}
    </>
  )
}
