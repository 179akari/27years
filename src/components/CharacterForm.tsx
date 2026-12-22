import { useEffect, useState } from 'react'
import { supabase, uploadImage, compressImage } from '../supabase'
import { fetchEntries, fetchSources } from '../data'
import type { Character, Entry } from '../types'

export default function CharacterForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const [form, setForm] = useState<Partial<Character>>({ name: '', cognition: '', image_url: null })
  const [entries, setEntries] = useState<Entry[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [file, setFile] = useState<File | null>(null)
  const [fileHint, setFileHint] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    if (!id) { setForm({ name: '', cognition: '', image_url: null }); setSelected(new Set()); return }
    supabase.from('characters').select('*').eq('id', id).single().then(({ data }) => {
      if (data) setForm(data as Character)
    })
    fetchSources().then(all => setSelected(new Set(all.filter(s => s.character_id === id).map(s => s.entry_id))))
  }, [id])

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
      onDone()
    } catch (err) { setMsg((err as Error).message) }
    finally { setLoading(false) }
  }

  function onFileChange(f: File | null) {
    setFile(f)
    setFileHint('')
    if (!f) return
    setFileHint('正在优化图片…')
    compressImage(f).then(c => {
      const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`
      setFileHint(c === f
        ? `原图 ${kb(f.size)}（保留原格式）`
        : `原图 ${kb(f.size)} → 压缩后 ${kb(c.size)}，省 ${Math.round((1 - c.size / f.size) * 100)}%`)
    }).catch(() => setFileHint('图片优化失败，保存时将重试'))
  }

  function toggleEntry(eid: string) {
    setSelected(s => {
      const n = new Set(s)
      n.has(eid) ? n.delete(eid) : n.add(eid)
      return n
    })
  }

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
          <div className="source-checks">
            {entries.length === 0 && <span className="form-hint">暂无条目，请先添加条目。</span>}
            {entries.map(e => (
              <label key={e.id}>
                <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleEntry(e.id)} />
                {e.title}
              </label>
            ))}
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
