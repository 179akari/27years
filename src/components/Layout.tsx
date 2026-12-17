import { NavLink, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function Layout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<boolean>(false)
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(!!data.user))
    const { data: sub } = supabase.auth.onAuthStateChange((_event) => {
      supabase.auth.getUser().then(({ data }) => setUser(!!data.user))
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">27年<small>A PERSONAL ARCHIVE</small></Link>
          <nav className="site-nav">
            <NavLink to="/" end>时间线</NavLink>
            <NavLink to="/reading">阅读</NavLink>
            <NavLink to="/watching">观影</NavLink>
            <NavLink to="/other">其他</NavLink>
            <NavLink to="/2027">2027 年度</NavLink>
            <NavLink to="/characters">人物志</NavLink>
            <NavLink to="/tags">标签</NavLink>
            <NavLink to="/admin" className="nav-admin">{user ? '管理' : '登录'}</NavLink>
          </nav>
        </div>
      </header>
      <main className="container">{children}</main>
      <footer className="site-footer">27年 · 阅读 / 观影 / 其他 · 2027</footer>
    </>
  )
}
