import { NavLink, Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const NAV = [
  { to: '/', cn: '时间线', en: 'Timeline', end: true },
  { to: '/reading', cn: '阅读', en: 'Reading' },
  { to: '/watching', cn: '观影', en: 'Watching' },
  { to: '/other', cn: '其他', en: 'Others' },
  { to: '/2027', cn: '年度', en: 'Annual' },
  { to: '/characters', cn: '人物&设定', en: 'People & Settings' },
  { to: '/tags', cn: '标签', en: 'Index' },
]

const FLOAT_CHARS = ['★', '♡', '✿', '✦', '☁']

export default function Layout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<boolean>(false)
  const [progress, setProgress] = useState(0)
  const [showTop, setShowTop] = useState(false)
  const location = useLocation()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(!!data.user))
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      supabase.auth.getUser().then(({ data }) => setUser(!!data.user))
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const total = h.scrollHeight - h.clientHeight
      setProgress(total > 0 ? (h.scrollTop / total) * 100 : 0)
      setShowTop(h.scrollTop > 360)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => { window.scrollTo({ top: 0 }) }, [location.pathname])

  return (
    <>
      <div className="scroll-progress" style={{ width: `${progress}%` }} />
      <div className="floaties" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37 + 6) % 96}%`,
              animationDuration: `${13 + (i % 5) * 3}s`,
              animationDelay: `${-i * 2.3}s`,
              fontSize: `${16 + (i % 4) * 5}px`,
            }}
          >{FLOAT_CHARS[i % FLOAT_CHARS.length]}</span>
        ))}
      </div>
      <header className="site-header">
        <div className="mast-stage">
          <span className="mast-spark sp-1" aria-hidden="true">✦</span>
          <span className="mast-spark sp-2" aria-hidden="true">✧</span>
          <span className="mast-spark sp-3" aria-hidden="true">♡</span>
          <span className="mast-spark sp-4" aria-hidden="true">✦</span>
          <span className="mast-spark sp-5" aria-hidden="true">✿</span>
          <span className="mast-spark sp-6" aria-hidden="true">✧</span>
          <span className="mast-spark sp-7" aria-hidden="true">✧</span>
          <span className="mast-spark sp-8" aria-hidden="true">✦</span>
          <span className="mast-spark sp-9" aria-hidden="true">✧</span>
          <span className="mast-spark sp-10" aria-hidden="true">✦</span>
          <Link to="/" className="mast-home" aria-label="回到时间线" title="回到时间线">
            <span className="mast-home-ring" aria-hidden="true" />
            <span className="mast-home-star" aria-hidden="true">✦</span>
            <span className="mast-home-tip" aria-hidden="true">回到时间线 ↗</span>
          </Link>
        </div>
        <div className="mast-lace" aria-hidden="true" />
        <nav className="toc-nav">
          <div className="toc-inner">
            {NAV.map((n, i) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => `toc-item ${isActive ? 'active' : ''}`}
              >
                <span className="toc-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="toc-cn">{n.cn}</span>
                <span className="toc-en">{n.en}</span>
              </NavLink>
            ))}
            <NavLink to="/admin" className={({ isActive }) => `toc-item nav-admin ${isActive ? 'active' : ''}`}>
              <span className="toc-no">↗</span>
              <span className="toc-cn">{user ? '管理' : '登录'}</span>
            </NavLink>
          </div>
        </nav>
      </header>
      <main className="container">{children}</main>
      <footer className="site-footer">27年 · 阅读 / 观影 / 其他 · 2027　♥</footer>
      <button
        className={`back-top ${showTop ? 'show' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="返回顶部"
      >↑</button>
    </>
  )
}
