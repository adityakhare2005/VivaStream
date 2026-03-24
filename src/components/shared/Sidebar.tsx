'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import toast from 'react-hot-toast'

interface NavItem {
  href: string
  icon: string
  label: string
}

interface NavSection {
  label: string
  items: NavItem[]
}

interface SidebarProps {
  role: 'admin' | 'faculty' | 'student'
  userName: string
  navSections: NavSection[]
}

export default function Sidebar({ role, userName, navSections }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  const initials = userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const avatarBg =
    role === 'admin'
      ? 'linear-gradient(135deg,#8b5cf6,#6d28d9)'
      : role === 'faculty'
      ? 'linear-gradient(135deg,#06b6d4,#0284c7)'
      : 'linear-gradient(135deg,#10b981,#059669)'

  const handleLogout = async () => {
    setLoggingOut(true)
    await fetch('/api/auth/logout', { method: 'POST' })
    toast.success('Logged out')
    router.push('/login')
  }

  return (
    <aside
      className="fixed top-0 left-0 bottom-0 w-64 flex flex-col z-50"
      style={{ background: '#061428', borderRight: '1px solid rgba(59,130,246,0.12)' }}
    >
      {/* Logo */}
      <div className="px-5 py-6" style={{ borderBottom: '1px solid rgba(59,130,246,0.12)' }}>
        <div
          className="font-syne text-2xl font-extrabold"
          style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
        >
          VivaStream
        </div>
        <div className="text-xs text-slate-500 mt-1 tracking-widest uppercase">University Management</div>
      </div>

      {/* User */}
      <div className="px-4 py-4 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-syne font-bold text-sm text-white flex-shrink-0"
          style={{ background: avatarBg }}
        >
          {initials}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">{userName}</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider">{role}</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.label} className="mb-4">
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-widest px-2 py-1 mb-1">
              {section.label}
            </div>
            {section.items.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm font-medium transition-all"
                  style={{
                    color: isActive ? '#60a5fa' : '#64748b',
                    background: isActive ? 'rgba(59,130,246,0.12)' : 'transparent',
                    border: isActive ? '1px solid rgba(59,130,246,0.2)' : '1px solid transparent',
                  }}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3" style={{ borderTop: '1px solid rgba(59,130,246,0.1)' }}>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-navy-800 transition-all"
        >
          <span>🚪</span>
          <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
        </button>
      </div>
    </aside>
  )
}
