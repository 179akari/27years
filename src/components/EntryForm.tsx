import { useEffect, useState } from 'react'
import { supabase, parseBV, uploadImage } from '../supabase'
import { fetchEntries } from '../data'
import type { Entry, EntryType, EntrySubtype, EntryStatus } from '../types'

const empty = (): Partial<Entry> => ({
  type: 'reading', subtype: null, title: '', creator: '', status: 'done', rating: null,
  started_at: null, finished_at: new Date().toISOString().slice(0, 10), tags: [], note: '',
  cover_url: null, source_url: null, bvid: null, parent_id: null, year: 2027,
})

export default function EntryForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const [form, setForm] = useState<Partial<Entry>>(empty())
  const [entries, setEntries] = useState<Entry[]>([])
  const [tagText, setTagText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetchEntries().then(setEntries).catch(console.error) }, [])
  useEffect(() => {
    if (!id) { setForm(empty()); return }
    supabase.from('entries').select('*').eq('id', id).single().then(({ data }) => {
      if (data) {
        setForm(data as Entry)
        setTagText((data.tags || []).join(', '))
      }
    })
  }, [id])

  const set = (k: keyof Entry, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  function onSourceChange(v: string) {
    set('source_url', v || null)
    const bv = parseBV(v)
    if (bv) set('bvid', bv)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg('')
    try {
      let coverUrl = form.cover_url || null
      if (file) coverUrl = await uploadImage('covers', file)
      const payload = {
        type: form.type, subtype: form.subtype || null, title: form.title,
        creator: form.creator || null, status: form.status, rating: form.rating,
        started_at: form.started_at || null, finished_at: form.finished_at || null,
        tags: tagText.split(/[,，]/).map(t => t.trim()).filter(Boolean),
        note: form.note || null, cover_url: coverUrl, source_url: form.source_url || null,
        bvid: form.bvid || null, parent_id: form.parent_id || null, year: form.year || 2027,
        updated_at: new Date().toISOString(),
      }
      const { error } = id
        ? await supabase.from('entries').update(payload).eq('id', id)
        : await supabase.from('entries').insert(payload)
      if (error) throw error
      onDone()
    } catch (err) {
      setMsg((err as Error).message)
    } finally { setLoading(false) }
  }

  const parentOptions = entries.filter(e => e.id !== id)

  return (
    <form className="form-card" onSubmit={save}>
      <div className="form-grid">
        <div className="form-field">
          <label>类型</label>
          <select value={form.type} onChange={e => set('type', e.target.value as EntryType)}>
            <option value="reading">阅读</option><option value="watching">观影</option><option value="other">其他</option>
          </select>
        </div>
        {form.type === 'other' && (
          <div className="form-field">
            <label>细分类</label>
            <select value={form.subtype || ''} onChange={e => set('subtype', (e.target.value || null) as EntrySubtype | null)}>
              <option value="">未分类</option><option value="video">视频/短片</option>
              <option value="post">推文/帖子</option><option value="article">网页文章</option>
            </select>
          </div>
        )}
        <div className="form-field full">
          <label>标题 *</label>
          <input value={form.title || ''} onChange={e => set('title', e.target.value)} required />
        </div>
        <div className="form-field">
          <label>创作者 / 作者 / UP 主</label>
          <input value={form.creator || ''} onChange={e => set('creator', e.target.value)} />
        </div>
        <div className="form-field">
          <label>状态</label>
          <select value={form.status} onChange={e => set('status', e.target.value as EntryStatus)}>
            <option value="want">想看</option><option value="doing">进行中</option>
            <option value="done">已完成</option><option value="dropped">弃坑</option>
          </select>
        </div>
        <div className="form-field">
          <label>评分（0.5 – 5.0，留空为不评分）</label>
          <input type="number" min="0.5" max="5" step="0.5" value={form.rating ?? ''}
            onChange={e => set('rating', e.target.value === '' ? null : Number(e.target.value))} />
        </div>
        <div className="form-field">
          <label>年份</label>
          <input type="number" value={form.year ?? 2027} onChange={e => set('year', Number(e.target.value))} />
        </div>
        <div className="form-field">
          <label>开始日期</label>
          <input type="date" value={form.started_at || ''} onChange={e => set('started_at', e.target.value || null)} />
        </div>
        <div className="form-field">
          <label>完成日期</label>
          <input type="date" value={form.finished_at || ''} onChange={e => set('finished_at', e.target.value || null)} />
        </div>
        <div className="form-field full">
          <label>来源链接（B 站视频可直接粘贴，自动解析 BV 号）</label>
          <input value={form.source_url || ''} onChange={e => onSourceChange(e.target.value)} placeholder="https://www.bilibili.com/video/BV…" />
          {form.bvid && <span className="form-hint">已解析 BV 号：{form.bvid}</span>}
        </div>
        <div className="form-field">
          <label>BV 号（可手填）</label>
          <input value={form.bvid || ''} onChange={e => set('bvid', e.target.value || null)} />
        </div>
        <div className="form-field">
          <label>所属父条目（无限层级，可留空）</label>
          <select value={form.parent_id || ''} onChange={e => set('parent_id', e.target.value || null)}>
            <option value="">（顶层条目）</option>
            {parentOptions.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="form-field full">
          <label>标签（逗号分隔）</label>
          <input value={tagText} onChange={e => setTagText(e.target.value)} placeholder="游戏, 剧情, 年度精选" />
        </div>
        <div className="form-field full">
          <label>短评 / 笔记 / 剧情 summary</label>
          <textarea value={form.note || ''} onChange={e => set('note', e.target.value)} />
        </div>
        <div className="form-field full">
          <label>封面图片</label>
          <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} />
          {form.cover_url && <span className="form-hint">已有封面：{form.cover_url.slice(-24)}</span>}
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
