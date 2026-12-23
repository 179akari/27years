import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { entryPath, formatDate, searchEntries } from '../data'
import type { Entry } from '../types'
import { TYPE_LABEL } from '../types'

/** 统一的条目搜索框（可放在管理 / 分类 / 人物志页） */
export function SearchBar({ value, onChange, placeholder = '搜索条目（标题 / 创作者 / 笔记 / 标签 / BV 号）…' }: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="search-bar">
      <span className="search-ico" aria-hidden="true">⌕</span>
      <input
        className="search-input"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && <button className="search-clear" onClick={() => onChange('')} title="清除搜索">×</button>}
    </div>
  )
}

/** 搜索结果列表：展示所有层级命中的条目，含上级路径，直接定位到最下级详情 */
export function EntrySearchResults({ entries, keyword, allEntries }: {
  entries: Entry[]
  keyword: string
  allEntries: Entry[]
}) {
  const hits = useMemo(() => searchEntries(entries, keyword), [entries, keyword])
  const byId = useMemo(() => new Map(allEntries.map(e => [e.id, e])), [allEntries])

  if (!keyword.trim()) return null
  return (
    <section className="search-results">
      <div className="section-head">
        <h2>搜索到的条目</h2>
        <span className="count">{hits.length} 条 · 可直接进入最下级</span>
      </div>
      {hits.length === 0 ? (
        <div className="empty">没有找到匹配的条目</div>
      ) : (
        <div className="catalog">
          {hits.map((e, i) => {
            const path = entryPath(e, byId)
            return (
              <Link className="catalog-row" to={`/item/${e.id}`} key={e.id}>
                <span className="catalog-no">{String(i + 1).padStart(2, '0')}</span>
                {e.cover_url
                  ? <img className="catalog-thumb" src={e.cover_url} alt={e.title} loading="lazy" />
                  : <div className="catalog-thumb ph">{e.title.slice(0, 1)}</div>}
                <div className="catalog-main">
                  <div className="catalog-title">{e.title}</div>
                  <div className="catalog-meta">
                    <span>{TYPE_LABEL[e.type]}</span>
                    <span>{formatDate(e.finished_at || e.started_at)}</span>
                    {path && <span className="catalog-path">{path}</span>}
                  </div>
                </div>
                <span className="catalog-badge">打开 ↗</span>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
