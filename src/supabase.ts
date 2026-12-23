import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

export const supabase = createClient(url, key)

/** 从 B 站链接/文本中解析 BV 号（如 BV1xx411c7mD） */
export function parseBV(input: string): string | null {
  const m = input.match(/BV[0-9A-Za-z]{10}/)
  return m ? m[0] : null
}

/** 从分享文案中提取第一个可用的 http(s) 链接，兼容整段复制的 B 站分享文本 */
export function extractUrl(input: string | null | undefined): string | null {
  if (!input) return null
  const s = input.trim()
  if (/^https?:\/\/\S+$/i.test(s)) return s
  const m = s.match(/https?:\/\/[^\s\u3000-\u303f\uff00-\uffef<>「」【】（）()]+/i)
  if (!m) return /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(s) ? `https://${s}` : null
  return m[0].replace(/[.,;:!?，。；：！？、]+$/, '')
}

/** 上传前压缩的最大边长与 WebP 质量 */
const MAX_EDGE = 1400
const WEBP_QUALITY = 0.82
const compressedCache = new WeakMap<File, File>()

interface DecodedImage {
  width: number
  height: number
  source: CanvasImageSource
  close: () => void
}

async function loadImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { width: bmp.width, height: bmp.height, source: bmp, close: () => bmp.close() }
    } catch {
      // 部分浏览器不支持该解码选项，回退到 <img>
    }
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('图片解码失败'))
      el.src = objectUrl
    })
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      source: img,
      close: () => URL.revokeObjectURL(objectUrl),
    }
  } catch (err) {
    URL.revokeObjectURL(objectUrl)
    throw err
  }
}

/**
 * 压缩图片：长边限制 1400px、转 WebP（质量 0.82）。
 * 动图 / SVG 原样保留；压缩后反而更大也保留原图。
 * 同一个 File 对象只处理一次，便于表单预展示压缩效果后直接上传。
 */
export async function compressImage(file: File): Promise<File> {
  const cached = compressedCache.get(file)
  if (cached) return cached
  const out = await doCompress(file)
  compressedCache.set(file, out)
  return out
}

async function doCompress(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file
  }
  if (file.type === 'image/webp' && file.size <= 150 * 1024) return file

  const img = await loadImage(file)
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))
    if (scale === 1 && file.type === 'image/webp' && file.size <= 300 * 1024) return file

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img.source, 0, 0, width, height)

    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY))
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file

    const out = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', {
      type: 'image/webp',
      lastModified: Date.now(),
    })
    compressedCache.set(out, out)
    console.info(
      `[27years] 图片压缩 ${(file.size / 1024).toFixed(0)} KB → ${(out.size / 1024).toFixed(0)} KB (${width}×${height})`,
    )
    return out
  } finally {
    img.close()
  }
}

function extFromMime(type: string): string {
  if (type === 'image/webp') return 'webp'
  if (type === 'image/jpeg') return 'jpg'
  if (type === 'image/png') return 'png'
  if (type === 'image/gif') return 'gif'
  if (type === 'image/svg+xml') return 'svg'
  return 'jpg'
}

/** 上传图片到指定公开桶，返回公开 URL（自动压缩） */
export async function uploadImage(
  bucket: 'covers' | 'characters',
  file: File,
): Promise<string> {
  const prepared = await compressImage(file)
  const ext = extFromMime(prepared.type)
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, prepared, {
    cacheControl: '3600',
    contentType: prepared.type || `image/${ext}`,
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
