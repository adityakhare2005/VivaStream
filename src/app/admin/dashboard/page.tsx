'use client'

import { useEffect, useState } from 'react'
import Topbar from '@/components/shared/Topbar'
import { StatCard, Card, SectionHeader, ProgressBar, LoadingSpinner, Badge } from '@/components/ui'

interface CourseProgress {
  courseCode: string; courseName: string; semester: string; totalTeams: number
  phase1: { done: number; pct: number }
  phase2: { done: number; pct: number }
  phase3: { done: number; pct: number }
}

interface Stats {
  totals: { totalStudents: number; totalFaculty: number; totalTeams: number; totalCourses: number }
  evaluations: { completed: number; pending: number; scheduled: number }
  courseProgress: CourseProgress[]
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats').then(r => r.json()).then(d => {
      if (d.success) setStats(d.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <><Topbar title="Dashboard" badge={{ label: 'AY 2025–26', color: 'violet' }} /><LoadingSpinner /></>

  return (
    <>
      <Topbar title="Dashboard" badge={{ label: 'AY 2025–26', color: 'violet' }} />
      <div className="p-7 animate-fade-in-up">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard icon="👥" value={stats?.totals.totalTeams ?? 0} label="Active Teams" color="blue" />
          <StatCard icon="🎓" value={stats?.totals.totalStudents ?? 0} label="Students" color="cyan" />
          <StatCard icon="👨‍🏫" value={stats?.totals.totalFaculty ?? 0} label="Faculty" color="violet" />
          <StatCard icon="📚" value={stats?.totals.totalCourses ?? 0} label="Courses" color="green" />
        </div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <StatCard icon="✅" value={stats?.evaluations.completed ?? 0} label="Vivas Completed" color="green" />
          <StatCard icon="📅" value={stats?.evaluations.scheduled ?? 0} label="Scheduled" color="blue" />
          <StatCard icon="⏳" value={stats?.evaluations.pending ?? 0} label="Pending" color="amber" />
        </div>

        {/* Phase Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <SectionHeader title="Phase Progress by Course">
              <Badge color="blue">Live</Badge>
            </SectionHeader>
            {stats?.courseProgress.length === 0 && (
              <p className="text-slate-500 text-sm">No courses yet. Add courses to see progress.</p>
            )}
            {stats?.courseProgress.map((c) => (
              <div key={c.courseCode} className="mb-6 last:mb-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-syne font-bold text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}>{c.courseCode}</span>
                    <span className="text-sm text-white">{c.courseName}</span>
                  </div>
                  <span className="text-xs text-slate-500">Sem {c.semester} · {c.totalTeams} teams</span>
                </div>
                {[
                  { label: 'Phase 1', data: c.phase1, color: '#10b981' },
                  { label: 'Phase 2', data: c.phase2, color: '#3b82f6' },
                  { label: 'Phase 3', data: c.phase3, color: '#8b5cf6' },
                ].map(({ label, data, color }) => (
                  <div key={label} className="mb-2">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>{label}</span>
                      <span>{data.done}/{c.totalTeams} ({data.pct}%)</span>
                    </div>
                    <ProgressBar value={data.pct} color={color} />
                  </div>
                ))}
              </div>
            ))}
          </Card>

          <Card>
            <SectionHeader title="Quick Actions" />
            <div className="space-y-3">
              {[
                { icon: '📤', label: 'Import Teams from CSV', href: '/admin/import', color: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.2)' },
                { icon: '🎯', label: 'Auto-Assign Evaluators', href: '/admin/assign-evaluators', color: 'rgba(139,92,246,0.1)', border: 'rgba(139,92,246,0.2)' },
                { icon: '👤', label: 'Add New User', href: '/admin/users', color: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.2)' },
                { icon: '📚', label: 'Create New Course', href: '/admin/courses', color: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)' },
                { icon: '📋', label: 'View All Vivas', href: '/admin/vivas', color: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
              ].map((a) => (
                <a
                  key={a.href}
                  href={a.href}
                  className="flex items-center gap-3 p-3.5 rounded-xl border text-sm font-medium text-slate-200 hover:text-white transition-all"
                  style={{ background: a.color, borderColor: a.border }}
                >
                  <span className="text-lg">{a.icon}</span>
                  <span>{a.label}</span>
                  <span className="ml-auto text-slate-500">→</span>
                </a>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
