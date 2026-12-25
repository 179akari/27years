import { useEffect, useRef } from 'react'

export interface MomentDraft {
  mark: string
  content: string
}

function autoHeight(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function MarkInput({ value, onInput }: { value: string; onInput: (v: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && document.activeElement !== el && el.textContent !== value) el.textContent = value
  }, [value])
  return (
    <span ref={ref} className="m-mark" contentEditable suppressContentEditableWarning spellCheck={false}
      onInput={e => onInput(e.currentTarget.textContent || '')}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
  )
}

/** 精彩瞬间编辑：标记 + 解释，统一圈画，自由加减行 */
export default function MomentEditor({
  value, onChange,
}: { value: MomentDraft[]; onChange: (v: MomentDraft[]) => void }) {
  const rowsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    rowsRef.current?.querySelectorAll<HTMLTextAreaElement>('textarea.me-text').forEach(autoHeight)
  }, [value.length])

  const update = (i: number, k: keyof MomentDraft, v: string) => {
    const next = value.map((m, idx) => idx === i ? { ...m, [k]: v } : m)
    onChange(next)
  }

  return (
    <div className="mom-edit">
      <div ref={rowsRef}>
        {value.map((m, i) => (
          <div className="me-row" key={i}>
            <div className="me-mark-col"><MarkInput value={m.mark} onInput={v => update(i, 'mark', v)} /></div>
            <textarea className="me-text" value={m.content} rows={1}
              onChange={e => update(i, 'content', e.target.value)}
              onInput={e => autoHeight(e.currentTarget)} />
            <div className="me-del-col">
              <button type="button" className="btn-del" title="删除这一行"
                onClick={() => onChange(value.filter((_, idx) => idx !== i))}>×</button>
            </div>
          </div>
        ))}
      </div>
      <div className="me-add">
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange([...value, { mark: '', content: '' }])}>
          ＋ 添一行
        </button>
      </div>
    </div>
  )
}
