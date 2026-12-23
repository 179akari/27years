import { useEffect, useState } from 'react'
import { supabase, parseBV, extractUrl, uploadImage, compressImage } from '../supabase'
import { fetchEntries } from '../data'
import ParentPicker from './ParentPicker'
import TagPicker, { splitTags } from './TagPicker'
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
  const [fileHint, setFileHint] = useState('')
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

  function onSourceChange(v: string) {
    const url = extractUrl(v)
    set('source_url', url)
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
        tags: splitTags(tagText),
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
          <label>来源链接（可直接粘贴整段分享文案，自动提取链接与 BV 号）</label>
          <input value={form.source_url || ''} onChange={e => onSourceChange(e.target.value)} placeholder="粘贴 B 站分享文案或 https://…" />
          {form.bvid && <span className="form-hint">已解析 BV 号：{form.bvid}</span>}
        </div>
        <div className="form-field">
          <label>BV 号（可手填）</label>
          <input value={form.bvid || ''} onChange={e => set('bvid', e.target.value || null)} />
        </div>
        <div className="form-field full">
          <label>所属上级记录（可搜索，无限层级，可留空）</label>
          <ParentPicker
            value={form.parent_id || null}
            onChange={v => set('parent_id', v)}
            entries={entries}
            selfId={id}
          />
        </div>
        <div className="form-field full">
          <label>标签（可点选用过的标签，也可直接输入，逗号分隔）</label>
          <TagPicker value={tagText} onChange={setTagText} entries={entries} />
        </div>
        <div className="form-field full">
          <label>短评 / 笔记 / 剧情 summary</label>
          <textarea value={form.note || ''} onChange={e => set('note', e.target.value)} />
        </div>
        <div className="form-field full">
          <label>封面图片（自动压缩为 WebP，长边不超过 1400px）</label>
          <input type="file" accept="image/*" onChange={e => onFileChange(e.target.files?.[0] || null)} />
          {fileHint && <span className="form-hint">{fileHint}</span>}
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
