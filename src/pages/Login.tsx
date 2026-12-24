import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const rawNext = params.get('next') || ''
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/admin'

  async function signIn(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setMsg(error.message)
    else nav(next, { replace: true })
  }

  return (
    <div className="narrow">
      <div className="page-head">
        <div className="page-kicker">Private</div>
        <h1 className="page-title">管理登录</h1>
        <p className="page-sub">仅站点主人可写入内容。</p>
      </div>
      <form className="form-card" onSubmit={signIn}>
        <div className="form-grid">
          <div className="form-field full">
            <label>邮箱</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-field full">
            <label>密码</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn" type="submit" disabled={loading}>{loading ? '登录中…' : '登录'}</button>
          {msg && <span className="error-msg">{msg}</span>}
        </div>
        <p className="form-hint" style={{ marginTop: 16 }}>
          首次使用：在 Supabase → Authentication → Users → Add user 手动创建账号后即可在此登录。
        </p>
      </form>
    </div>
  )
}
