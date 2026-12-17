import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

export const supabase = createClient(url, key)

/** 从 B 站链接/文本中解析 BV 号（如 BV1xx411c7mD） */
export function parseBV(input: string): string | null {
  const m = input.match(/BV[0-9A-Za-z]{10}/)
  return m ? m[0] : null
}

/** 上传图片到指定公开桶，返回公开 URL */
export async function uploadImage(
  bucket: 'covers' | 'characters',
  file: File,
): Promise<string> {
  const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'jpg'
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
