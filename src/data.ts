import { supabase } from './supabase'
import type { Entry, Character, CharacterSource, CharacterRelation, EntryMoment, SettingItem, SettingSource } from './types'

export interface TreeNode {
  entry: Entry
  children: TreeNode[]
}

export async function fetchEntries(): Promise<Entry[]> {
  const { data, error } = await supabase
    .from('entries').select('*').order('finished_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Entry[]
}

export async function fetchCharacters(): Promise<Character[]> {
  const { data, error } = await supabase
    .from('characters').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Character[]
}

export async function fetchSources(): Promise<CharacterSource[]> {
  const { data, error } = await supabase.from('character_sources').select('*')
  if (error) throw error
  return (data ?? []) as CharacterSource[]
}

/** 人物关系；表未建立时安静返回空数组，避免影响站内其他页面 */
export async function fetchRelations(): Promise<CharacterRelation[]> {
  try {
    const { data, error } = await supabase.from('character_relations').select('*')
    if (error) { console.warn('character_relations:', error.message); return [] }
    return (data ?? []) as CharacterRelation[]
  } catch (err) {
    console.warn('character_relations:', err)
    return []
  }
}

/** 统计关系标签的使用次数（按次数降序、名称排序） */
export function relationStats(rows: CharacterRelation[]): [string, number][] {
  const m = new Map<string, number>()
  rows.forEach(r => (r.relations || []).forEach(t => {
    const k = t.trim()
    if (k) m.set(k, (m.get(k) || 0) + 1)
  }))
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/** 条目精彩瞬间；表未建立时安静返回空数组 */
export async function fetchMoments(): Promise<EntryMoment[]> {
  try {
    const { data, error } = await supabase.from('entry_moments').select('*')
    if (error) { console.warn('entry_moments:', error.message); return [] }
    return ((data ?? []) as EntryMoment[]).sort((a, b) =>
      (a.entry_id === b.entry_id ? a.position - b.position : a.entry_id.localeCompare(b.entry_id)))
  } catch (err) {
    console.warn('entry_moments:', err)
    return []
  }
}

/** 设定志；表未建立时安静返回空数组 */
export async function fetchSettings(): Promise<SettingItem[]> {
  try {
    const { data, error } = await supabase.from('settings').select('*').order('created_at', { ascending: false })
    if (error) { console.warn('settings:', error.message); return [] }
    return ((data ?? []) as SettingItem[]).map(s => ({
      ...s,
      rows: Array.isArray(s.rows) ? s.rows.map(r => Array.isArray(r) ? r.map(String) : []) : [],
    }))
  } catch (err) {
    console.warn('settings:', err)
    return []
  }
}

/** 设定 ↔ 关联作品；表未建立时安静返回空数组 */
export async function fetchSettingSources(): Promise<SettingSource[]> {
  try {
    const { data, error } = await supabase.from('setting_sources').select('*')
    if (error) { console.warn('setting_sources:', error.message); return [] }
    return (data ?? []) as SettingSource[]
  } catch (err) {
    console.warn('setting_sources:', err)
    return []
  }
}

export type TagZone = 'reading' | 'watch'
export interface TagStat { tag: string; count: number; zone: TagZone }

/** 按条目类型统计标签归属：阅读一区、观影/其他一区，不混用 */
export function entryTagStats(entries: Entry[]): TagStat[] {
  const m = new Map<string, { reading: number; watch: number; first: TagZone }>()
  for (const e of entries) {
    const z: TagZone = e.type === 'reading' ? 'reading' : 'watch'
    for (const raw of e.tags || []) {
      const t = raw.trim()
      if (!t) continue
      const cur = m.get(t)
      if (cur) cur[z] += 1
      else m.set(t, { reading: z === 'reading' ? 1 : 0, watch: z === 'watch' ? 1 : 0, first: z })
    }
  }
  return Array.from(m.entries())
    .map(([tag, s]) => ({
      tag,
      count: s.reading + s.watch,
      zone: s.reading > s.watch ? 'reading' : s.watch > s.reading ? 'watch' : s.first,
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

/** 按标签下作品数量分档配色（粉 / 薄荷 / 淡紫；关系：薄荷 / 珊瑚 / 奶油黄） */
export function tagToneClass(count: number, max: number, rel = false): string {
  const r = count / Math.max(1, max)
  if (rel) return r > 0.6 ? 'r1' : r > 0.3 ? 'r2' : 'r3'
  return r > 0.6 ? 't1' : r > 0.3 ? 't2' : 't3'
}

export function splitTags(text: string): string[] {
  return Array.from(new Set(text.split(/[,，]/).map(t => t.trim()).filter(Boolean)))
}

/** 由扁平条目构建无限层级树；孤儿节点按顶层处理 */
export function buildTree(entries: Entry[]): TreeNode[] {
  const map = new Map<string, TreeNode>()
  entries.forEach(e => map.set(e.id, { entry: e, children: [] }))
  const roots: TreeNode[] = []
  entries.forEach(e => {
    const node = map.get(e.id)!
    if (e.parent_id && map.has(e.parent_id)) map.get(e.parent_id)!.children.push(node)
    else roots.push(node)
  })
  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      const ad = a.entry.finished_at || a.entry.created_at
      const bd = b.entry.finished_at || b.entry.created_at
      return bd.localeCompare(ad)
    })
    nodes.forEach(n => sort(n.children))
  }
  sort(roots)
  return roots
}

/** 只统计叶子节点（没有子条目的条目） */
export function leafEntries(entries: Entry[]): Entry[] {
  const parentIds = new Set(entries.map(e => e.parent_id).filter(Boolean))
  return entries.filter(e => !parentIds.has(e.id))
}

/** 按完成/开始/创建时间倒序（最近的在前） */
export function sortByRecent(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) =>
    (b.finished_at || b.started_at || b.created_at || '')
      .localeCompare(a.finished_at || a.started_at || a.created_at || ''))
}

/** 在所有层级条目中搜索（含最下级），可直接定位到命中条目 */
export function searchEntries(entries: Entry[], keyword: string): Entry[] {
  const kw = keyword.trim().toLowerCase()
  if (!kw) return []
  return sortByRecent(entries).filter(e =>
    [e.title, e.creator, e.note, e.bvid, ...(e.tags || [])]
      .some(v => (v || '').toLowerCase().includes(kw)))
}

/** 条目的上级路径，如「偶像活动初代 / 偶像活动第一季」 */
export function entryPath(e: Entry, byId: Map<string, Entry>): string {
  const parts: string[] = []
  let cur = e
  const seen = new Set<string>()
  while (cur.parent_id && byId.has(cur.parent_id) && !seen.has(cur.parent_id)) {
    seen.add(cur.parent_id)
    cur = byId.get(cur.parent_id)!
    parts.unshift(cur.title)
  }
  return parts.join(' / ')
}

export function monthKey(e: Entry): string {
  const d = e.finished_at || e.started_at || e.created_at
  return d.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-')
  return `${y} 年 ${Number(m)} 月`
}

export function formatDate(d: string | null): string {
  return d ? d.replace(/-/g, '.') : '—'
}

export function stars(rating: number | null): string {
  if (rating == null) return ''
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return '★'.repeat(full) + (half ? '☆' : '') + '✧'.repeat(5 - full - (half ? 1 : 0))
}
