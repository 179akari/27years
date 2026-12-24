import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEntries, fetchRelations, leafEntries, relationStats, stars } from '../data'
import type { CharacterRelation, Entry, EntryType } from '../types'
import { TYPE_LABEL } from '../types'

export default function Year() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [relations, setRelations] = useState<CharacterRelation[]>([])
  useEffect(() => {
    fetchEntries().then(setEntries).catch(console.error)
    fetchRelations().then(setRelations).catch(console.error)
  }, [])

  const leaves = useMemo(() => leafEntries(entries).filter(e => e.year === 2027), [entries])

  const monthly = useMemo(() => {
    const arr = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, c: 0 }))
    leaves.forEach(e => {
      const d = e.finished_at || e.started_at || e.created_at
      const m = Number(d.slice(5, 7))
      if (m >= 1 && m <= 12) arr[m - 1].c++
    })
    return arr
  }, [leaves])

  const byType = useMemo(() => {
    const r = { reading: 0, watching: 0, other: 0 }
    leaves.forEach(e => { r[e.type]++ })
    return r
  }, [leaves])

  const top = useMemo(() => leaves.filter(e => e.rating != null)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8), [leaves])

  const max = Math.max(...monthly.map(m => m.c), 1)
  const nowMonth = new Date().getMonth() + 1

  // ===== 自动生成的年度小结 =====
  const summary = useMemo(() => {
    // 口味偏好：高频标签 + 最偏爱的分类
    const tagCount = new Map<string, number>()
    leaves.forEach(e => (e.tags || []).forEach(t => {
      const k = t.trim()
      if (k) tagCount.set(k, (tagCount.get(k) || 0) + 1)
    }))
    // 人物关系作为标签的一部分加入年度统计
    const relStats = relationStats(relations)
    relStats.forEach(([t, c]) => tagCount.set(t, (tagCount.get(t) || 0) + c))
    const relSet = new Set(relStats.map(([t]) => t))
    const topTags = Array.from(tagCount.entries())
      .sort((a, b) => b[1] - a[1]).slice(0, 8)

    const typeCount = leaves.reduce((r, e) => { r[e.type] = (r[e.type] || 0) + 1; return r },
      {} as Record<EntryType, number>)
    const favoriteType = (Object.keys(typeCount) as EntryType[])
      .sort((a, b) => (typeCount[b] || 0) - (typeCount[a] || 0))[0]

    // 高分与清单
    const rated = leaves.filter(e => e.rating != null)
    const avg = rated.length
      ? rated.reduce((s, e) => s + (e.rating || 0), 0) / rated.length : 0
    const perfect = rated.filter(e => (e.rating || 0) >= 9).length
    const done = leaves.filter(e => e.status === 'done').length
    const doing = leaves.filter(e => e.status === 'doing').length
    const want = leaves.filter(e => e.status === 'want').length

    // 连成一段话
    const parts: string[] = []
    if (leaves.length) {
      parts.push(`这一年，你留下了 ${leaves.length} 条记录`)
      if (favoriteType && typeCount[favoriteType]) {
        parts.push(`其中最偏爱「${TYPE_LABEL[favoriteType]}」，占了 ${typeCount[favoriteType]} 条`)
      }
      parts.push('。')
    }
    const tasteLine = leaves.length ? parts.join('') : '这一年还没有留下记录，等开始添第一笔，小结就会慢慢长出来。'

    const tagLine = topTags.length
      ? `翻看标签，「${topTags.slice(0, 3).map(t => t[0]).join('」「')}」是你这一年里最常写下的关键词。`
      : ''

    const scoreLine = rated.length
      ? `为 ${rated.length} 条打过分，平均 ${avg.toFixed(1)} 星${perfect ? `，其中 ${perfect} 条给出了满分级别的好评` : ''}。`
      : '还没有评分记录，读到心动的部分时不妨打个分。'

    const listLine = `已读完/看完 ${done} 条，正在进行的 ${doing} 条，还有 ${want} 条静静躺在想看清单里。`

    return { topTags, relSet, relStats, tasteLine, tagLine, scoreLine, listLine }
  }, [leaves, relations])

  // 分类占比圆环（conic-gradient）
  const total = leaves.length || 1
  const rPct = byType.reading / total * 100
  const wPct = byType.watching / total * 100
  const oPct = byType.other / total * 100
  const donutBg = `conic-gradient(
    var(--green) 0 ${rPct}%,
    var(--pink) ${rPct}% ${rPct + wPct}%,
    var(--blue) ${rPct + wPct}% ${rPct + wPct + oPct}%,
    var(--line) ${rPct + wPct + oPct}% 100%)`

  return (
    <>
      <div className="page-head reveal">
        <div className="page-kicker">Annual report</div>
        <h1 className="page-title">2027 年度回顾</h1>
        <p className="page-sub">只统计最末级条目，不含被包含的上级系列。</p>
      </div>

      <div className="stats-grid reveal">
        <div className="stat-box"><div className="stat-num">{leaves.length}</div><div className="stat-label">总条目</div></div>
        <div className="stat-box"><div className="stat-num">{byType.reading}</div><div className="stat-label">阅读</div></div>
        <div className="stat-box"><div className="stat-num">{byType.watching}</div><div className="stat-label">观影</div></div>
        <div className="stat-box"><div className="stat-num">{byType.other}</div><div className="stat-label">其他</div></div>
      </div>

      <div className="section-head reveal"><h2>年度小结</h2><span className="count">Editor's Note</span></div>
      <div className="year-summary reveal-1">
        <p className="summary-lead">{summary.tasteLine}</p>
        {summary.tagLine && <p className="summary-line">{summary.tagLine}</p>}
        <div className="summary-chips">
          {summary.topTags.map(([tag, n]) => (
            <span className={`summary-chip${summary.relSet.has(tag) ? ' rel' : ''}`} key={tag}># {tag}<i>×{n}</i></span>
          ))}
        </div>
        <div className="legend-line"><span>白底 = 类型标签（条目）</span><span>薄荷底 = 关系标签（人物）</span></div>
        <div className="summary-divider" />
        <p className="summary-line"><b>最在意的关系</b>　{summary.relStats.slice(0, 5).map(([t, c]) => `「${t}」${c} 次`).join('、') || '暂无'}</p>
        <p className="summary-line"><b>高分与清单</b>　{summary.scoreLine}</p>
        <p className="summary-line">{summary.listLine}</p>
      </div>

      <div className="infographic reveal-1">
        <div className="info-panel">
          <h3>分类占比</h3>
          <div className="donut-wrap">
            <div className="donut" style={{ background: donutBg, position: 'relative' }}>
              <div style={{
                position: 'absolute', inset: 26, borderRadius: '50%', background: 'var(--card)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <b style={{ fontFamily: 'var(--display)', fontSize: 26, lineHeight: 1 }}>{leaves.length}</b>
                <span style={{ fontSize: 10, color: 'var(--ink-faint)' }}>条记录</span>
              </div>
            </div>
            <div className="donut-legend">
              <span><i style={{ background: 'var(--green)' }} />阅读 {byType.reading}</span>
              <span><i style={{ background: 'var(--pink)' }} />观影 {byType.watching}</span>
              <span><i style={{ background: 'var(--blue)' }} />其他 {byType.other}</span>
            </div>
          </div>
        </div>
        <div className="info-panel">
          <h3>月度节奏</h3>
          <div className="bars">
            {monthly.map(({ m, c }) => (
              <div className={`bar-col ${m === nowMonth ? 'curr' : ''}`} key={m} title={`${m} 月：${c} 条`}>
                <div className="bar" style={{ height: `${Math.max(3, c / max * 100)}%` }} />
                <span className="bar-lb">{m}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="section-head"><h2>月度热力</h2><span className="count">当前月高亮</span></div>
      <div className="heatmap">
        {monthly.map(({ m, c }) => (
          <div
            key={m}
            className={`heat-cell heat-${Math.min(4, Math.ceil(c / max * 4))} ${m === nowMonth ? 'curr' : ''}`}
            title={`${m} 月：${c} 条`}
          >{m}</div>
        ))}
      </div>

      <div className="section-head"><h2>年度高分</h2><span className="count">TOP {top.length}</span></div>
      {top.length === 0 ? <div className="empty">暂无评分</div> : (
        <ol className="top-list">
          {top.map(e => (
            <li key={e.id}>
              <Link to={`/item/${e.id}`}>{e.title} <span style={{ color: 'var(--ink-faint)' }}>· {TYPE_LABEL[e.type]}</span></Link>
              <span className="stars">{stars(e.rating)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
