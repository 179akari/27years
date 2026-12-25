import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchEntries, fetchSettings, fetchSettingSources } from '../data'
import type { Entry, SettingItem, SettingSource } from '../types'

export default function SettingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [settings, setSettings] = useState<SettingItem[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [sources, setSources] = useState<SettingSource[]>([])
  useEffect(() => {
    fetchSettings().then(setSettings).catch(console.error)
    fetchEntries().then(setEntries).catch(console.error)
    fetchSettingSources().then(setSources).catch(console.error)
  }, [])

  const s = settings.find(x => x.id === id)
  const entryById = useMemo(() => new Map(entries.map(e => [e.id, e])), [entries])
  const works = useMemo(() => sources.filter(x => x.setting_id === id)
    .map(x => entryById.get(x.entry_id)).filter(Boolean) as Entry[], [sources, id, entryById])

  if (!s) return <div className="empty">设定不存在或尚未加载。</div>
  const cols = Math.max(0, ...s.rows.map(r => r.length))

  return (
    <>
      <div className="breadcrumb">
        <Link to="/characters?col=settings">人物&amp;设定</Link><span>/</span>设定志<span>/</span>{s.name}
      </div>
      <div className="page-head">
        <div className="page-kicker">Setting</div>
        <h1 className="page-title">{s.name}</h1>
      </div>
      <div className="form-card">
        <h2 className="setting-title">具体内容</h2>
        {cols > 0 && s.rows.length > 0 ? (
          <table className="setting-table"><tbody>
            {s.rows.map((r, i) => (
              <tr key={i}>
                {Array.from({ length: cols }, (_, j) => {
                  const text = r[j] || ''
                  const hl = j === s.highlight_col
                  return <td key={j} className={hl ? 'hl' : ''}>{hl && text ? <span>{text}</span> : text}</td>
                })}
              </tr>
            ))}
          </tbody></table>
        ) : <div className="empty">暂无具体内容</div>}

        <h2 className="setting-title" style={{ marginTop: 24 }}>关联作品</h2>
        <div className="tag-wrap">
          {works.map(e => (
            <Link key={e.id} className="tag-pill mint" to={`/item/${e.id}`}>{e.title}</Link>
          ))}
        </div>
        <div className="form-actions">
          <button className="btn" type="button" onClick={() => navigate(`/admin?edit=setting&id=${encodeURIComponent(s.id)}`)}>
            ✎ 编辑这份设定
          </button>
          <Link className="btn btn-ghost" to="/characters?col=settings">返回人物&amp;设定</Link>
        </div>
      </div>
    </>
  )
}
