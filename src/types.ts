export type EntryType = 'reading' | 'watching' | 'other'
export type EntrySubtype = 'video' | 'post' | 'article'
export type EntryStatus = 'want' | 'doing' | 'done' | 'dropped'

export interface Entry {
  id: string
  type: EntryType
  subtype: EntrySubtype | null
  title: string
  creator: string | null
  status: EntryStatus
  rating: number | null
  started_at: string | null
  finished_at: string | null
  tags: string[]
  note: string | null
  cover_url: string | null
  source_url: string | null
  bvid: string | null
  parent_id: string | null
  year: number
  created_at: string
  updated_at: string
}

export interface Character {
  id: string
  name: string
  cognition: string | null
  image_url: string | null
  created_at: string
  updated_at: string
}

export interface CharacterSource {
  character_id: string
  entry_id: string
}

/** 人物关系：character_id 对 related_id 的一组关系标签（单向记录，详情双向展示） */
export interface CharacterRelation {
  character_id: string
  related_id: string
  relations: string[]
  note?: string
  created_at?: string
  updated_at?: string
}

/** 人物编辑表单里的一组关系草稿 */
export interface RelationDraft {
  tags: string[]
  note: string
}

/** 条目精彩瞬间：时刻/集数标记 + 解释 */
export interface EntryMoment {
  id: string
  entry_id: string
  position: number
  mark: string
  content: string
}

/** 设定志：rows 为二维数组，highlight_col 为圈画列序号（-1 表示不圈画） */
export interface SettingItem {
  id: string
  name: string
  rows: string[][]
  highlight_col: number
  created_at?: string
  updated_at?: string
}

export interface SettingSource {
  setting_id: string
  entry_id: string
}

export const TYPE_LABEL: Record<EntryType, string> = {
  reading: '阅读',
  watching: '观影',
  other: '其他',
}

export const SUBTYPE_LABEL: Record<EntrySubtype, string> = {
  video: '视频/短片',
  post: '推文/帖子',
  article: '网页文章',
}

export const STATUS_LABEL: Record<EntryStatus, string> = {
  want: '想看',
  doing: '进行中',
  done: '已完成',
  dropped: '弃坑',
}

export function entryHref(e: Entry): string {
  return `/item/${e.id}`
}
