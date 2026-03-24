'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, Button, LoadingSpinner, TeamIdPill, CourseTag, Badge, EmptyState, Alert } from '@/components/ui'

interface VivaEntry {
  _id: string; phase: number; status: string
  teamId: { _id: string; teamId: string; name: string; section: string; members: { _id: string; name: string; rollNo: string; section: string }[]; courseId: { code: string; name: string } }
  grades: { studentId: { name: string; rollNo: string }; marks: number; isAbsent: boolean }[]
  prevPhaseGrades: { studentId: { name: string; rollNo: string }; marks: number; remarks: string; isAbsent: boolean }[] | null
}

export default function FacultyVivasPage() {
  const [vivas, setVivas] = useState<VivaEntry[]>([])
  const [loading, setLoading] = useState(true)

  const fetchVivas = () => {
    fetch('/api/faculty/vivas').then(r => r.json()).then(d => {
      if (d.success) setVivas(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchVivas() }, [])

  const updateStatus = async (evalId: string, status: string) => {
    try {
      const res = await fetch('/api/faculty/vivas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluationId: evalId, status }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(status === 'in_progress' ? '▶ Viva started!' : 'Status updated!')
      fetchVivas()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
  }

  const pending = vivas.filter(v => v.status !== 'completed')
  const done = vivas.filter(v => v.status === 'completed')

  const statusColor = (s: string): Parameters<typeof Badge>[0]['color'] =>
    s === 'completed' ? 'green' : s === 'scheduled' ? 'blue' : s === 'in_progress' ? 'cyan' : 'amber'

  const renderViva = (v: VivaEntry) => (
    <Card key={v._id} className="mb-4">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <TeamIdPill teamId={v.teamId?.teamId} />
            {v.teamId?.courseId && <CourseTag code={v.teamId.courseId.code} />}
            <Badge color="violet">Phase {v.phase}</Badge>
            <Badge color={statusColor(v.status)}>{v.status.replace('_', ' ')}</Badge>
          </div>
          <div className="font-syne font-bold text-white">{v.teamId?.name}</div>
          <div className="text-sm text-slate-400">{v.teamId?.courseId?.name}</div>
        </div>
      </div>

      {/* Previous phase remarks */}
      {v.prevPhaseGrades && v.prevPhaseGrades.length > 0 && (
        <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(139,92,246,0.07)', border: '1px solid rgba(139,92,246,0.15)' }}>
          <p className="text-xs text-violet-400 uppercase tracking-wider font-semibold mb-2">📋 Phase {v.phase - 1} Evaluator Remarks</p>
          <div className="space-y-1.5">
            {v.prevPhaseGrades.map((g, i) => (
              <div key={i} className="text-sm">
                <span className="text-slate-400 font-medium">{(g.studentId as { name: string }).name}:</span>{' '}
                <span className="text-violet-300 italic">&quot;{g.remarks || 'No remarks'}&quot;</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Members */}
      <div className="mb-4">
        <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Team Members</p>
        <div className="space-y-2">
          {v.teamId?.members?.map(m => {
            const g = v.grades?.find(gr => (gr.studentId as unknown as { _id?: string } | string) === m._id ||
              (typeof gr.studentId === 'object' && 'rollNo' in gr.studentId && gr.studentId.rollNo === m.rollNo))
            return (
              <div key={m._id} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white" style={{ background: '#1e4d8c' }}>{m.name[0]}</div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-white">{m.name}</div>
                  <div className="text-xs text-slate-500">{m.rollNo} · Sec {m.section}</div>
                </div>
                {g ? (
                  <div className="text-right">
                    <div className="font-syne font-bold text-base" style={{ color: g.isAbsent ? '#f43f5e' : g.marks >= 75 ? '#10b981' : '#f59e0b' }}>
                      {g.isAbsent ? 'Absent' : `${g.marks}/100`}
                    </div>
                  </div>
                ) : <Badge color="amber">Pending</Badge>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Actions */}
      {v.status !== 'completed' && (
        <div className="flex gap-3">
          {v.status === 'scheduled' && (
            <Button variant="primary" onClick={() => updateStatus(v._id, 'in_progress')}>▶ Start Viva</Button>
          )}
          {v.status === 'in_progress' && (
            <a href="/faculty/grading"><Button variant="success">📝 Grade & Complete</Button></a>
          )}
          {(v.status === 'scheduled' || v.status === 'in_progress') && (
            <Button variant="warning" onClick={() => toast('Contact admin to reschedule.')}>Reschedule</Button>
          )}
          {v.status === 'pending' && <Alert type="info">Waiting for student to book a slot.</Alert>}
        </div>
      )}
      {v.status === 'completed' && <Alert type="success">Viva completed and graded.</Alert>}
    </Card>
  )

  return (
    <>
      <Topbar title="Viva Queue" badge={{ label: pending.length > 0 ? `${pending.length} Pending` : 'All Done', color: pending.length > 0 ? 'amber' : 'green' }} />
      <div className="p-7">
        {loading ? <LoadingSpinner /> : vivas.length === 0 ? (
          <EmptyState icon="🎤" title="No vivas assigned" subtitle="The admin will assign you as evaluator for teams." />
        ) : (
          <>
            {pending.length > 0 && (
              <div className="mb-8">
                <h3 className="font-syne text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Pending / Upcoming</h3>
                {pending.map(renderViva)}
              </div>
            )}
            {done.length > 0 && (
              <div>
                <h3 className="font-syne text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Completed</h3>
                {done.map(renderViva)}
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
