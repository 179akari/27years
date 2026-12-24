import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchCharacters, fetchRelations } from '../data'
import { supabase } from '../supabase'
import type { Character, CharacterRelation } from '../types'

/** 两人关系的详情页：展示关系标签与关系阐释 */
export default function RelationNote() {
  const { a, b } = useParams<{ a: string; b: string }>()
  const navigate = useNavigate()
  const [chars, setChars] = useState<Character[]>([])
  const [relations, setRelations] = useState<CharacterRelation[]>([])
  useEffect(() => {
    fetchCharacters().then(setChars).catch(console.error)
    fetchRelations().then(setRelations).catch(console.error)
  }, [])

  const byId = useMemo(() => new Map(chars.map(c => [c.id, c])), [chars])
  const ca = a ? byId.get(a) : undefined
  const cb = b ? byId.get(b) : undefined
  const row = relations.find(r =>
    (r.character_id === a && r.related_id === b) || (r.character_id === b && r.related_id === a)
  )
  const tags = row?.relations || []
  const backTag = tags[0]
  const note = (row?.note || '').trim()

  async function goEdit() {
    if (!a || !b) return
    // 关系由其中一方持有，打开持有方人物编辑并定位到另一方的关系阐释
    const ownerId = row?.character_id === b ? b : a
    const otherId = ownerId === a ? b : a
    const target = `/admin?edit=character&id=${encodeURIComponent(ownerId)}&focus=${encodeURIComponent(otherId)}`
    const { data } = await supabase.auth.getUser()
    navigate(data.user ? target : `/login?next=${encodeURIComponent(target)}`)
  }

  if (!ca || !cb) return <div className="empty">人物不存在或尚未加载。</div>

  return (
    <>
      <div className="breadcrumb">
        <Link to="/tags">标签</Link><span>/</span>
        {backTag ? <Link to={`/relation/${encodeURIComponent(backTag)}`}>{backTag}</Link> : <span>关系</span>}
        <span>/</span>关系详情
      </div>
      <div className="page-head" style={{ marginBottom: 6 }}>
        <div className="page-kicker">Relation Note</div>
        <h1 className="page-title">{ca.name} / {cb.name}</h1>
        <p className="page-sub">
          {tags.length ? tags.join(' · ') : '暂未填写关系标签'}
          {backTag && <> · <Link to={`/relation/${encodeURIComponent(backTag)}`}>返回「{backTag}」</Link></>}
        </p>
      </div>
      <div className="note-sheet">
        <div className="sheet-pair">
          <Link to={`/character/${ca.id}`} title={ca.name}>
            {ca.image_url ? <img src={ca.image_url} alt={ca.name} />
              : <span className="sheet-avatar-ph">{ca.name.slice(0, 1)}</span>}
          </Link>
          <span className="heart">♡</span>
          <Link to={`/character/${cb.id}`} title={cb.name}>
            {cb.image_url ? <img src={cb.image_url} alt={cb.name} />
              : <span className="sheet-avatar-ph">{cb.name.slice(0, 1)}</span>}
          </Link>
        </div>
        <div className="sheet-tags">
          {tags.map(t => <Link className="rel-tag" to={`/relation/${encodeURIComponent(t)}`} key={t}>{t}</Link>)}
        </div>
        <h4 className="sheet-label">关系阐释 <small>Relation Note</small></h4>
        <div className={`sheet-body${note ? '' : ' empty'}`}>
          {note || '还没有写下这段关系的阐释'}
        </div>
        <div className="sheet-actions">
          <button className="btn" type="button" onClick={goEdit}>✎ 编辑这段关系</button>
        </div>
      </div>
    </>
  )
}
