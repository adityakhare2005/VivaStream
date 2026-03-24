// ─── StatCard ───────────────────────────────────────────────
interface StatCardProps {
  icon: string
  value: number | string
  label: string
  sub?: string
  color?: 'blue' | 'cyan' | 'green' | 'amber' | 'violet' | 'rose'
}

const colorMap = {
  blue: { bg: 'rgba(59,130,246,0.12)', corner: '#3b82f6' },
  cyan: { bg: 'rgba(6,182,212,0.12)', corner: '#06b6d4' },
  green: { bg: 'rgba(16,185,129,0.12)', corner: '#10b981' },
  amber: { bg: 'rgba(245,158,11,0.12)', corner: '#f59e0b' },
  violet: { bg: 'rgba(139,92,246,0.12)', corner: '#8b5cf6' },
  rose: { bg: 'rgba(244,63,94,0.12)', corner: '#f43f5e' },
}

export function StatCard({ icon, value, label, sub, color = 'blue' }: StatCardProps) {
  const c = colorMap[color]
  return (
    <div
      className="relative overflow-hidden rounded-xl p-5 border transition-colors card-hover"
      style={{ background: '#0a1f3d', borderColor: 'rgba(59,130,246,0.15)' }}
    >
      <div
        className="absolute top-0 right-0 w-20 h-20 rounded-bl-full"
        style={{ background: c.corner, opacity: 0.08 }}
      />
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center text-lg mb-3"
        style={{ background: c.bg }}
      >
        {icon}
      </div>
      <div className="font-syne text-3xl font-extrabold text-white">{value}</div>
      <div className="text-sm text-slate-400 mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-1">{sub}</div>}
    </div>
  )
}

// ─── Badge ──────────────────────────────────────────────────
type BadgeColor = 'blue' | 'green' | 'amber' | 'violet' | 'cyan' | 'rose' | 'slate'

const badgeClasses: Record<BadgeColor, string> = {
  blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  violet: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
  cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
  rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
  slate: 'bg-slate-700/50 text-slate-400 border-slate-600/30',
}

export function Badge({ children, color = 'blue' }: { children: React.ReactNode; color?: BadgeColor }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wide ${badgeClasses[color]}`}>
      {children}
    </span>
  )
}

// ─── PhaseTimeline ───────────────────────────────────────────
export function PhaseTimeline({ currentPhase }: { currentPhase: number }) {
  return (
    <div className="flex items-center gap-0 mt-2">
      {[1, 2, 3].map((ph, i) => {
        const done = ph < currentPhase
        const active = ph === currentPhase
        return (
          <div key={ph} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-syne border-2 transition-all"
                style={{
                  background: done ? '#10b981' : active ? '#3b82f6' : '#0d2b54',
                  borderColor: done ? '#10b981' : active ? '#3b82f6' : '#1e4d8c',
                  color: done || active ? 'white' : '#64748b',
                  boxShadow: active ? '0 0 0 4px rgba(59,130,246,0.2)' : undefined,
                }}
              >
                {done ? '✓' : ph}
              </div>
              <div
                className="text-xs mt-1.5 font-medium"
                style={{ color: done ? '#34d399' : active ? '#60a5fa' : '#475569' }}
              >
                P{ph}
              </div>
            </div>
            {i < 2 && (
              <div
                className="w-12 h-0.5 mb-5"
                style={{ background: ph < currentPhase ? '#10b981' : '#1e4d8c' }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── TeamIdPill ───────────────────────────────────────────────
export function TeamIdPill({ teamId }: { teamId: string }) {
  return (
    <span
      className="inline-block font-syne text-xs font-bold px-2.5 py-1 rounded"
      style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.25)' }}
    >
      {teamId}
    </span>
  )
}

// ─── CourseTag ────────────────────────────────────────────────
const courseTagColors: Record<string, { bg: string; text: string }> = {
  FS: { bg: 'rgba(59,130,246,0.15)', text: '#60a5fa' },
  CD: { bg: 'rgba(139,92,246,0.15)', text: '#a78bfa' },
  AI: { bg: 'rgba(6,182,212,0.15)', text: '#22d3ee' },
  OS: { bg: 'rgba(245,158,11,0.15)', text: '#fbbf24' },
  ML: { bg: 'rgba(16,185,129,0.15)', text: '#34d399' },
  CN: { bg: 'rgba(244,63,94,0.15)', text: '#fb7185' },
}

export function CourseTag({ code }: { code: string }) {
  const c = courseTagColors[code] || { bg: 'rgba(100,116,139,0.2)', text: '#94a3b8' }
  return (
    <span
      className="font-syne font-bold text-xs uppercase tracking-wider px-2.5 py-1 rounded"
      style={{ background: c.bg, color: c.text }}
    >
      {code}
    </span>
  )
}

// ─── SectionChip ─────────────────────────────────────────────
export function SectionChip({ section }: { section: string }) {
  return (
    <span
      className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded"
      style={{ background: 'rgba(6,182,212,0.1)', color: '#22d3ee', border: '1px solid rgba(6,182,212,0.2)' }}
    >
      {section}
    </span>
  )
}

// ─── EmptyState ───────────────────────────────────────────────
export function EmptyState({ icon = '📭', title, subtitle }: { icon?: string; title: string; subtitle?: string }) {
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-3 opacity-40">{icon}</div>
      <div className="text-slate-300 font-medium">{title}</div>
      {subtitle && <div className="text-slate-500 text-sm mt-1">{subtitle}</div>}
    </div>
  )
}

// ─── Card ─────────────────────────────────────────────────────
export function Card({ children, className = '', padding = true }: { children: React.ReactNode; className?: string; padding?: boolean }) {
  return (
    <div
      className={`rounded-xl border ${padding ? 'p-6' : ''} ${className}`}
      style={{ background: '#0a1f3d', borderColor: 'rgba(59,130,246,0.15)' }}
    >
      {children}
    </div>
  )
}

// ─── SectionHeader ───────────────────────────────────────────
export function SectionHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="font-syne text-base font-bold text-white">{title}</h2>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}

// ─── Alert ───────────────────────────────────────────────────
type AlertType = 'info' | 'warning' | 'success' | 'error'

const alertStyles: Record<AlertType, { bg: string; border: string; text: string; icon: string }> = {
  info: { bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.2)', text: '#93c5fd', icon: 'ℹ️' },
  warning: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', text: '#fcd34d', icon: '⚠️' },
  success: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', text: '#6ee7b7', icon: '✅' },
  error: { bg: 'rgba(244,63,94,0.08)', border: 'rgba(244,63,94,0.2)', text: '#fda4af', icon: '❌' },
}

export function Alert({ type = 'info', children }: { type?: AlertType; children: React.ReactNode }) {
  const s = alertStyles[type]
  return (
    <div
      className="flex gap-3 items-start p-3.5 rounded-lg text-sm"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
    >
      <span className="flex-shrink-0">{s.icon}</span>
      <span>{children}</span>
    </div>
  )
}

// ─── LoadingSpinner ───────────────────────────────────────────
export function LoadingSpinner({ text = 'Loading...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <div className="text-sm text-slate-500">{text}</div>
    </div>
  )
}

// ─── ProgressBar ─────────────────────────────────────────────
export function ProgressBar({ value, color = '#3b82f6' }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#0d2b54' }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  )
}

// ─── Button ──────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'outline' | 'success' | 'warning' | 'danger' | 'ghost'

const btnStyles: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 hover:bg-blue-500 text-white',
  outline: 'bg-transparent border border-blue-900/40 text-slate-300 hover:border-blue-500 hover:text-white',
  success: 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30',
  warning: 'bg-amber-500/20 border border-amber-500/30 text-amber-400 hover:bg-amber-500/30',
  danger: 'bg-rose-500/15 border border-rose-500/25 text-rose-400 hover:bg-rose-500/25',
  ghost: 'bg-transparent text-slate-400 hover:text-white hover:bg-navy-700',
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

export function Button({ variant = 'primary', size = 'md', loading, children, className = '', ...props }: ButtonProps) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-6 py-3 text-base' : 'px-4 py-2 text-sm'
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${btnStyles[variant]} ${className}`}
    >
      {loading && <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />}
      {children}
    </button>
  )
}

// ─── Modal ───────────────────────────────────────────────────
export function Modal({ title, onClose, children, wide = false }: {
  title: string
  onClose: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(2,11,24,0.85)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto rounded-2xl p-7`}
        style={{ background: '#0a1f3d', border: '1px solid rgba(59,130,246,0.3)', boxShadow: '0 24px 48px rgba(0,0,0,0.5)' }}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-syne text-lg font-bold text-white">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            style={{ background: '#0d2b54', border: '1px solid rgba(59,130,246,0.15)' }}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── FormField ───────────────────────────────────────────────
export function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputClass = "w-full bg-navy-900 border border-blue-900/30 rounded-lg px-3.5 py-2.5 text-white text-sm outline-none focus:border-blue-500 transition-colors placeholder-slate-600"

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${props.className || ''}`} />
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`${inputClass} ${props.className || ''}`}
      style={{ background: '#020b18' }}
    />
  )
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputClass} min-h-[80px] resize-y ${props.className || ''}`} />
}
