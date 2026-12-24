import { useEffect, useMemo, useState } from 'react'
import { supabase, uploadImage, compressImage } from '../supabase'
import { fetchEntries, fetchSources, fetchCharacters, fetchRelations, relationStats, searchEntries, entryPath, sortByRecent } from '../data'
import type { Character, CharacterRelation, Entry, RelationDraft } from '../types'
import { SearchBar } from './EntrySearch'
import RelationPicker from './RelationPicker'

export default function CharacterForm({ id, focusId, onDone }: { id?: string; focusId?: string; onDone: () => void }) {
  const [form, setForm] = useState<Partial<Character>>({ name: '', cognition: '', image_url: null })
  const [entries, setEntries] = useState<Entry[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [file, setFile] = useState<File | null>(null)
  const [fileHint, setFileHint] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [sourceQ, setSourceQ] = useState('')
  const [chars, setChars] = useState<Character[]>([])
  const [allRelations, setAllRelations] = useState<CharacterRelation[]>([])
  const [relMap, setRelMap] = useState<Map<string, RelationDraft>>(new Map())

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchCharacters().then(setChars).catch(console.error)
    fetchRelations().then(setAllRelations).catch(console.error)
    if (!id) {
      setForm({ name: '', cognition: '', image_url: null })
      setSelected(new Set())
      setRelMap(new Map())
      return
    }
    supabase.from('characters').select('*').eq('id', id).single().then(({ data }) => {
      if (data) setForm(data as Character)
    })
    fetchSources().then(all => setSelected(new Set(all.filter(s => s.character_id === id).map(s => s.entry_id))))
    fetchRelations().then(all => setRelMap(new Map(
      all.filter(r => r.character_id === id)
        .map(r => [r.related_id, { tags: r.relations || [], note: r.note || '' }])
    )))
  }, [id])

  const relHistory = useMemo(() => relationStats(allRelations).map(([t]) => t), [allRelations])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg('')
    try {
      let imageUrl = form.image_url || null
      if (file) imageUrl = await uploadImage('characters', file)
      const payload = {
        name: form.name, cognition: form.cognition || null, image_url: imageUrl,
        updated_at: new Date().toISOString(),
      }
      let cid = id
      if (id) {
        const { error } = await supabase.from('characters').update(payload).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('characters').insert(payload).select('id').single()
        if (error) throw error
        cid = data.id
      }
      await supabase.from('character_sources').delete().eq('character_id', cid)
      if (selected.size > 0) {
        const rows = Array.from(selected).map(eid => ({ character_id: cid, entry_id: eid }))
        const { error } = await supabase.from('character_sources').insert(rows)
        if (error) throw error
      }
      await supabase.from('character_relations').delete().eq('character_id', cid)
      if (relMap.size > 0) {
        const now = new Date().toISOString()
        // 兼容尚未添加 note 列的旧表
        const noteReady = !(await supabase.from('character_relations').select('note').limit(1)).error
        const rows = Array.from(relMap.entries()).map(([related_id, d]) => ({
          character_id: cid, related_id, relations: d.tags || [],
          ...(noteReady ? { note: d.note || '' } : {}),
          updated_at: now,
        }))
        const { error } = await supabase.from('character_relations').insert(rows)
        if (error) throw error
      }
      onDone()
    } catch (err) { setMsg((err as Error).message) }
    finally { setLoading(false) }
  }

  function onFileChange(f: File | null) {
    setFile(null)
    setFileHint('')
    if (!f) return
    setFileHint('正在优化图片…')
    compressImage(f).then(c => {
      setFile(c)
      const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`
      setFileHint(c === f
        ? `原图 ${kb(f.size)}（保留原格式）`
        : `原图 ${kb(f.size)} → 压缩后 ${kb(c.size)}，省 ${Math.round((1 - c.size / f.size) * 100)}%`)
    }).catch(() => {
      setFile(f)
      setFileHint('图片优化失败，保存时将上传原图')
    })
  }

  function toggleEntry(eid: string) {
    setSelected(s => {
      const n = new Set(s)
      n.has(eid) ? n.delete(eid) : n.add(eid)
      return n
    })
  }

  const byId = useMemo(() => new Map(entries.map(e => [e.id, e])), [entries])
  const searching = !!sourceQ.trim()
  // 默认只列最近 5 条 + 已勾选条目；搜索时列出全站所有层级命中项
  const sourceRows = useMemo(() => {
    if (searching) return searchEntries(entries, sourceQ)
    const recent = sortByRecent(entries).slice(0, 5)
    const ids = new Set(recent.map(e => e.id))
    const extra = [...selected].map(id => byId.get(id)).filter((e): e is Entry => !!e && !ids.has(e.id))
    return [...recent, ...extra]
  }, [entries, sourceQ, searching, selected, byId])

  return (
    <form className="form-card" onSubmit={save}>
      <div className="form-grid">
        <div className="form-field full">
          <label>人物姓名 *</label>
          <input value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
        </div>
        <div className="form-field full">
          <label>认知（自由文本）</label>
          <textarea value={form.cognition || ''} onChange={e => setForm(f => ({ ...f, cognition: e.target.value }))}
            placeholder="何时何地认识这个角色，为什么记住他…" />
        </div>
        <div className="form-field full">
          <label>人物图片（一张主图，自动压缩为 WebP）</label>
          <input type="file" accept="image/*" onChange={e => onFileChange(e.target.files?.[0] || null)} />
          {fileHint && <span className="form-hint">{fileHint}</span>}
          {form.image_url && <span className="form-hint">已有图片：{form.image_url.slice(-24)}</span>}
        </div>
        <div className="form-field full">
          <label>出处（可多选条目，支持多条）</label>
          <SearchBar value={sourceQ} onChange={setSourceQ} placeholder="搜索全站条目（标题 / 创作者 / 笔记 / 标签 / BV 号）…" />
          <span className="form-hint">
            {searching
              ? `在全部 ${entries.length} 条中命中 ${sourceRows.length} 条`
              : `默认显示最近 5 条及已选条目（已选 ${selected.size} 条），可搜索全部`}
          </span>
          <div className="source-checks">
            {entries.length === 0 && <span className="form-hint">暂无条目，请先添加条目。</span>}
            {entries.length > 0 && sourceRows.length === 0 && <span className="form-hint">没有找到匹配的条目</span>}
            {sourceRows.map(e => {
              const path = entryPath(e, byId)
              return (
                <label className="source-check" key={e.id}>
                  <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleEntry(e.id)} />
                  <span className="source-check-main">
                    <span className="source-check-title">{e.title}</span>
                    {path && <span className="source-check-path">{path}</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
        <div className="form-field full">
          <label>人物关系</label>
          <RelationPicker characters={chars} currentId={id} value={relMap}
            onChange={setRelMap} history={relHistory} focusId={focusId} />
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
