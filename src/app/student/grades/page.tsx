'use client'

import { useEffect, useState } from 'react'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, LoadingSpinner, Badge, Alert, EmptyState, ProgressBar } from '@/components/ui'

interface GradeData {
  phase: number
  evaluator: { name: string }
  grade: { marks: number; remarks: string; isAbsent: boolean; gradedAt: string } | null
  teamGrades: { studentId: { name: string; rollNo: string }; marks: number; isAbsent: boolean }[]
  completedAt: string
}

export default function StudentGradesPage() {
  const [grades, setGrades] = useState<GradeData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/student/grades').then(r => r.json()).then(d => {
      if (d.success) setGrades(d.data)
    }).finally(() => setLoading(false))
  }, [])

  const getGradeColor = (marks: number) => marks >= 75 ? '#10b981' : marks >= 50 ? '#3b82f6' : '#f43f5e'
  const getGradeLetter = (marks: number) => marks >= 90 ? 'A+' : marks >= 80 ? 'A' : marks >= 70 ? 'B' : marks >= 60 ? 'C' : marks >= 50 ? 'D' : 'F'

  const totalMarks = grades.reduce((sum, g) => sum + (g.grade?.marks || 0), 0)
  const avgMarks = grades.length ? Math.round(totalMarks / grades.length) : 0

  return (
    <>
      <Topbar title="My Grades" badge={{ label: 'Student', color: 'green' }} />
      <div className="p-7">
        {loading ? <LoadingSpinner /> : grades.length === 0 ? (
          <EmptyState icon="🏆" title="No grades yet" subtitle="Grades will appear here after your viva evaluations are completed." />
        ) : (
          <>
            {/* Average */}
            {grades.length > 0 && (
              <Card className="mb-6">
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <div className="font-syne font-extrabold text-5xl" style={{ color: getGradeColor(avgMarks) }}>{avgMarks}</div>
                    <div className="text-xs text-slate-500 mt-1">Avg / 100</div>
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-slate-400 mb-2">Overall Performance</div>
                    <ProgressBar value={avgMarks} color={getGradeColor(avgMarks)} />
                    <div className="flex justify-between text-xs text-slate-600 mt-1">
                      <span>0</span><span>100</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="font-syne font-extrabold text-4xl text-white">{getGradeLetter(avgMarks)}</div>
                    <div className="text-xs text-slate-500 mt-1">Grade</div>
                  </div>
                </div>
              </Card>
            )}

            {/* Phase-wise grades */}
            <SectionHeader title="Phase-wise Results" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
              {[1, 2, 3].map(ph => {
                const g = grades.find(g => g.phase === ph)
                return (
                  <Card key={ph}>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Phase {ph}</div>
                    {g?.grade ? (
                      <div>
                        <div className="text-center py-3">
                          <div className="font-syne font-extrabold text-6xl" style={{ color: g.grade.isAbsent ? '#f43f5e' : getGradeColor(g.grade.marks) }}>
                            {g.grade.isAbsent ? 'AB' : g.grade.marks}
                          </div>
                          {!g.grade.isAbsent && <div className="text-slate-400 text-sm mt-1">/ 100</div>}
                        </div>
                        {g.grade.isAbsent && <Alert type="error">Marked absent</Alert>}
                        {g.grade.remarks && (
                          <div className="mt-3 p-3 rounded-lg text-sm italic" style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', color: '#c4b5fd' }}>
                            &quot;{g.grade.remarks}&quot;
                          </div>
                        )}
                        <div className="mt-2 text-xs text-slate-600">By: {g.evaluator?.name}</div>
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <div className="font-syne text-5xl font-bold opacity-20">—</div>
                        <div className="text-slate-600 text-sm mt-2">Not evaluated yet</div>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>

            {/* Team comparison */}
            {grades.map(g => g.teamGrades?.length > 1 && (
              <Card key={g.phase} className="mb-4">
                <SectionHeader title={`Phase ${g.phase} — Team Performance`}>
                  <Badge color="violet">Phase {g.phase}</Badge>
                </SectionHeader>
                <div className="space-y-3">
                  {g.teamGrades.map((tg, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs text-white" style={{ background: '#1e4d8c' }}>{tg.studentId?.name?.[0]}</div>
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <span className="text-sm text-slate-300">{tg.studentId?.name}</span>
                          <span className="font-syne font-bold text-sm" style={{ color: tg.isAbsent ? '#f43f5e' : getGradeColor(tg.marks) }}>
                            {tg.isAbsent ? 'Absent' : `${tg.marks}/100`}
                          </span>
                        </div>
                        {!tg.isAbsent && <ProgressBar value={tg.marks} color={getGradeColor(tg.marks)} />}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </>
        )}
      </div>
    </>
  )
}
