import { supabase } from './supabase'
import type { Entry, Character, CharacterSource } from './types'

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
