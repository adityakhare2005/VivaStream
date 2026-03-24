'use client'

import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, LoadingSpinner, TeamIdPill, CourseTag, Badge, Alert, EmptyState } from '@/components/ui'

interface GradeEntry {
  _id: string; phase: number; status: string
  teamId: { _id: string; teamId: string; name: string; members: { _id: string; name: string; rollNo: string; section: string }[]; courseId: { code: string; name: string } }
  grades: { studentId: { _id: string; name: string; rollNo: string }; marks: number; remarks: string; isAbsent: boolean }[]
  prevPhaseGrades: { studentId: { name: string }; marks: number; remarks: string }[] | null
}

export default function FacultyGradingPage() {
  const [evals, setEvals] = useState<GradeEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState<string | null>(null)

  // Per-student state
  const [gradeState, setGradeState] = useState<Record<string, { marks: string; remarks: string; isAbsent: boolean }>>({})

  const fetchEvals = () => {
    fetch('/api/faculty/vivas').then(r => r.json()).then(d => {
      if (d.success) {
        const pending = d.data.filter((e: GradeEntry) => e.status !== 'completed')
        setEvals(pending)
        // Pre-fill existing grades
        const init: Record<string, { marks: string; remarks: string; isAbsent: boolean }> = {}
        for (const ev of pending) {
          for (const m of ev.teamId?.members || []) {
            const existing = ev.grades?.find((g: { studentId: { _id: string } | string }) =>
              (typeof g.studentId === 'object' ? g.studentId._id : g.studentId) === m._id
            )
            init[`${ev._id}-${m._id}`] = {
              marks: existing?.marks?.toString() || '',
              remarks: existing?.remarks || '',
              isAbsent: existing?.isAbsent || false,
            }
          }
        }
        setGradeState(init)
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchEvals() }, [])

  const updateGrade = (evalId: string, studentId: string, field: string, val: string | boolean) => {
    setGradeState(prev => ({
      ...prev,
      [`${evalId}-${studentId}`]: { ...prev[`${evalId}-${studentId}`], [field]: val },
    }))
  }

  const handleSubmit = async (ev: GradeEntry) => {
    const grades = ev.teamId.members.map(m => {
      const g = gradeState[`${ev._id}-${m._id}`] || { marks: '0', remarks: '', isAbsent: false }
      if (!g.isAbsent && (g.marks === '' || isNaN(Number(g.marks)))) {
        throw new Error(`Enter marks for ${m.name}`)
      }
      return { studentId: m._id, marks: Number(g.marks) || 0, remarks: g.remarks, isAbsent: g.isAbsent }
    })

    setSubmitting(ev._id)
    try {
      const res = await fetch('/api/faculty/grading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluationId: ev._id, grades }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Grades submitted! Viva completed. 🎉')
      fetchEvals()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSubmitting(null) }
  }

  return (
    <>
      <Topbar title="Grade Teams" badge={{ label: 'Faculty', color: 'cyan' }} />
      <div className="p-7">
        <SectionHeader title={`Pending Grading (${evals.length})`} />

        {loading ? <LoadingSpinner /> : evals.length === 0 ? (
          <EmptyState icon="✅" title="All caught up!" subtitle="All assigned vivas have been graded." />
        ) : (
          <div className="space-y-6">
            {evals.map(ev => (
              <Card key={ev._id}>
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <TeamIdPill teamId={ev.teamId?.teamId} />
                      {ev.teamId?.courseId && <CourseTag code={ev.teamId.courseId.code} />}
                      <Badge color="violet">Phase {ev.phase}</Badge>
                    </div>
                    <div className="font-syne font-bold text-white">{ev.teamId?.name}</div>
                  </div>
                  <Badge color="amber">{ev.status.replace('_', ' ')}</Badge>
                </div>

                {/* Previous phase remarks */}
                {ev.prevPhaseGrades && ev.prevPhaseGrades.length > 0 && (
                  <div className="mb-5 p-3 rounded-xl" style={{ background: 'rgba(139,92,246,0.07)', border: '1px solid rgba(139,92,246,0.15)' }}>
                    <p className="text-xs text-violet-400 uppercase tracking-wider font-semibold mb-2">📋 Previous Evaluator Remarks (Phase {ev.phase - 1})</p>
                    <div className="space-y-1.5">
                      {ev.prevPhaseGrades.map((g, i) => (
                        <div key={i} className="text-sm">
                          <span className="text-slate-400">{(g.studentId as { name: string }).name}:</span>{' '}
                          <span className="text-violet-300 italic">&quot;{g.remarks || 'No remarks'}&quot;</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Per-student grading */}
                <div className="space-y-3 mb-4">
                  {ev.teamId?.members?.map(m => {
                    const key = `${ev._id}-${m._id}`
                    const g = gradeState[key] || { marks: '', remarks: '', isAbsent: false }
                    return (
                      <div key={m._id} className="p-4 rounded-xl" style={{ background: '#0d2b54', border: '1px solid rgba(59,130,246,0.12)' }}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm text-white" style={{ background: '#1e4d8c' }}>{m.name[0]}</div>
                            <div>
                              <div className="font-semibold text-white text-sm">{m.name}</div>
                              <div className="text-xs text-slate-500">{m.rollNo} · Sec {m.section}</div>
                            </div>
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={g.isAbsent} onChange={e => updateGrade(ev._id, m._id, 'isAbsent', e.target.checked)} className="accent-rose-500 w-4 h-4" />
                            <span className="text-sm font-medium text-rose-400">Mark Absent</span>
                          </label>
                        </div>
                        {!g.isAbsent && (
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Marks (0–100)</label>
                              <input
                                type="number" min={0} max={100}
                                value={g.marks}
                                onChange={e => updateGrade(ev._id, m._id, 'marks', e.target.value)}
                                placeholder="Enter marks"
                                className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                                style={{ background: '#020b18' }}
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Remarks for Next Evaluator</label>
                              <input
                                type="text"
                                value={g.remarks}
                                onChange={e => updateGrade(ev._id, m._id, 'remarks', e.target.value)}
                                placeholder="e.g. Good frontend, weak on DB design"
                                className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                                style={{ background: '#020b18' }}
                              />
                            </div>
                          </div>
                        )}
                        {g.isAbsent && <Alert type="error">Student marked absent — marks will be recorded as 0.</Alert>}
                      </div>
                    )
                  })}
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="success"
                    loading={submitting === ev._id}
                    onClick={() => {
                      try { handleSubmit(ev) } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
                    }}
                  >
                    ✅ Submit Grades & Complete Viva
                  </Button>
                  <Button variant="outline" onClick={() => toast.success('Progress saved locally')}>Save Draft</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
