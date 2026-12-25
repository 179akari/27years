import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { fetchEntries, fetchSettingSources } from '../data'
import type { Entry } from '../types'

const emptyRows = () => [['', '', '']]

/** 设定志编辑：名称、可加减行列的具体内容（可指定圈画列）、可搜索关联作品 */
export default function SettingForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const [name, setName] = useState('')
  const [rows, setRows] = useState<string[][]>(emptyRows())
  const [highlightCol, setHighlightCol] = useState(-1)
  const [works, setWorks] = useState<Set<string>>(new Set())
  const [entries, setEntries] = useState<Entry[]>([])
  const [workSearch, setWorkSearch] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    if (!id) {
      setName(''); setRows(emptyRows()); setHighlightCol(-1); setWorks(new Set()); return
    }
    supabase.from('settings').select('*').eq('id', id).single().then(({ data }) => {
      if (data) {
        setName(data.name || '')
        const rs = Array.isArray(data.rows)
          ? data.rows.map((r: unknown) => Array.isArray(r) ? r.map(String) : []) : []
        setRows(rs.length ? rs : emptyRows())
        setHighlightCol(typeof data.highlight_col === 'number' ? data.highlight_col : -1)
      }
    })
    fetchSettingSources().then(list => {
      setWorks(new Set(list.filter(r => r.setting_id === id).map(r => r.entry_id)))
    }).catch(console.error)
  }, [id])

  const cols = Math.max(2, ...rows.map(r => r.length))
  const workHits = useMemo(() => {
    const q = workSearch.trim().toLowerCase()
    return entries.filter(e => !q || [e.title, e.creator].some(v => (v || '').toLowerCase().includes(q)))
      .slice(0, q ? 8 : 6)
  }, [entries, workSearch])

  const setCell = (r: number, c: number, v: string) => {
    setRows(prev => prev.map((row, i) => {
      if (i !== r) return row
      const next = [...row]
      while (next.length <= c) next.push('')
      next[c] = v
      return next
    }))
  }

  const addRow = () => setRows(prev => [...prev, Array(cols).fill('')])
  const addCol = () => setRows(prev => prev.map(r => [...r, '']))
  const delRow = (i: number) => setRows(prev => prev.filter((_, idx) => idx !== i))
  const delCol = (j: number) => {
    if (cols <= 2) return
    setRows(prev => prev.map(r => r.filter((_, idx) => idx !== j)))
    if (highlightCol === j) setHighlightCol(-1)
    else if (highlightCol > j) setHighlightCol(highlightCol - 1)
  }
  const toggleWork = (eid: string) => {
    setWorks(prev => {
      const next = new Set(prev)
      next.has(eid) ? next.delete(eid) : next.add(eid)
      return next
    })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg('')
    try {
      const payload = {
        name: name.trim(),
        rows: rows.map(r => Array.from({ length: cols }, (_, j) => r[j] || '')),
        highlight_col: highlightCol,
        updated_at: new Date().toISOString(),
      }
      let sid = id
      if (id) {
        const { error } = await supabase.from('settings').update(payload).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('settings').insert(payload).select('id').single()
        if (error) throw error
        sid = data.id as string
      }
      const { error: delError } = await supabase.from('setting_sources').delete().eq('setting_id', sid)
      if (delError) throw delError
      if (works.size > 0) {
        const sourceRows = Array.from(works).map(entry_id => ({ setting_id: sid, entry_id }))
        const { error: insError } = await supabase.from('setting_sources').insert(sourceRows)
        if (insError) throw insError
      }
      onDone()
    } catch (err) {
      setMsg((err as Error).message)
    } finally { setLoading(false) }
  }

  return (
    <form className="form-card" onSubmit={save}>
      <div className="form-field" style={{ marginBottom: 18 }}>
        <label>名称</label>
        <input value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <label className="form-field-label">具体内容</label>
      <div style={{ overflowX: 'auto' }}>
        <table className="setting-edit-table">
          <thead>
            <tr>
              {Array.from({ length: cols }, (_, j) => (
                <th key={j} className={j === highlightCol ? 'hl-col' : ''}>
                  第 {j + 1} 列
                  <div className="col-ops">
                    <button type="button" className={`btn btn-xs ${j === highlightCol ? '' : 'btn-ghost'}`}
                      onClick={() => setHighlightCol(highlightCol === j ? -1 : j)}>圈画</button>
                    {cols > 2 && <button type="button" className="btn-del" title="删除这一列" onClick={() => delCol(j)}>×</button>}
                  </div>
                </th>
              ))}
              <th style={{ width: 26 }} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {Array.from({ length: cols }, (_, j) => (
                  <td key={j} className={j === highlightCol ? 'hl-col' : ''}>
                    <input value={row[j] || ''} onChange={e => setCell(i, j, e.target.value)} />
                  </td>
                ))}
                <td className="row-op">
                  <button type="button" className="btn-del" title="删除这一行" onClick={() => delRow(i)}>×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="setting-ops">
        <button type="button" className="btn btn-sm btn-mint" onClick={addRow}>＋ 加一行</button>
        <button type="button" className="btn btn-sm btn-mint" onClick={addCol}>＋ 加一列</button>
      </div>
      <div className="form-field" style={{ marginTop: 20 }}>
        <label>关联作品（可搜索）</label>
        <div className="pick-box">
          <input value={workSearch} onChange={e => setWorkSearch(e.target.value)} placeholder="搜索作品名" />
          <div className="pick-list">
            {workHits.map(e => (
              <button type="button" key={e.id}
                className={`pick-opt${works.has(e.id) ? ' on' : ''}`}
                onClick={() => toggleWork(e.id)}>{e.title}</button>
            ))}
          </div>
          <div className="picked">
            {Array.from(works).map(eid => {
              const e = entries.find(x => x.id === eid)
              if (!e) return null
              return <span key={eid}>{e.title}<b onClick={() => toggleWork(eid)}>×</b></span>
            })}
          </div>
        </div>
      </div>
      <div className="form-actions">
        <button className="btn" type="submit" disabled={loading}>{loading ? '保存中…' : '保存'}</button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>取消</button>
        {msg && <span className="error-msg">{msg}</span>}
      </div>
    </form>
  )
}
