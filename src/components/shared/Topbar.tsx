'use client'

interface TopbarProps {
  title: string
  badge?: { label: string; color: 'blue' | 'green' | 'amber' | 'violet' | 'cyan' | 'rose' }
  children?: React.ReactNode
}

const badgeStyles = {
  blue: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  green: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
  violet: 'bg-violet-500/15 text-violet-400 border border-violet-500/25',
  cyan: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25',
  rose: 'bg-rose-500/15 text-rose-400 border border-rose-500/25',
}

export default function Topbar({ title, badge, children }: TopbarProps) {
  return (
    <header
      className="h-16 flex items-center px-7 gap-4 sticky top-0 z-40"
      style={{ background: '#061428', borderBottom: '1px solid rgba(59,130,246,0.12)' }}
    >
      <h1 className="font-syne text-lg font-bold flex-1 text-white">{title}</h1>
      {badge && (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${badgeStyles[badge.color]}`}>
          {badge.label}
        </span>
      )}
      {children}
      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Connected" />
    </header>
  )
}
