'use client'

import { useEffect, useState } from 'react'
import Topbar from '@/components/shared/Topbar'
import { Card, LoadingSpinner, TeamIdPill, CourseTag, SectionChip, PhaseTimeline, Badge, EmptyState, Alert } from '@/components/ui'

interface MentoredTeam {
  _id: string; teamId: string; name: string; section: string; currentPhase: number
  courseId: { code: string; name: string; semester: string }
  members: { _id: string; name: string; rollNo: string }[]
  project: { _id: string; title: string; phases: { phase: number; mentorApprovalStatus: string }[] }
  evaluations: { phase: number; status: string; evaluatorId: { name: string } }[]
}

export default function FacultyMentoringPage() {
  const [teams, setTeams] = useState<MentoredTeam[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/faculty/mentored-teams').then(r => r.json()).then(d => {
      if (d.success) setTeams(d.data)
    }).finally(() => setLoading(false))
  }, [])

  return (
    <>
      <Topbar title="My Mentored Teams" badge={{ label: 'Faculty', color: 'cyan' }} />
      <div className="p-7">
        {loading ? <LoadingSpinner /> : teams.length === 0 ? (
          <EmptyState icon="📭" title="No teams assigned for mentoring" subtitle="Contact the admin to get teams assigned to you." />
        ) : (
          <>
            <Alert type="info">
              You are mentoring <strong>{teams.length} team(s)</strong>. Review their reports and approve/disapprove before their viva.
            </Alert>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 mt-5">
              {teams.map(team => {
                const phaseData = team.project?.phases?.find(p => p.phase === team.currentPhase)
                const approvalStatus = phaseData?.mentorApprovalStatus || 'not_submitted'
                const approvalColor = approvalStatus === 'approved' ? 'green' : approvalStatus === 'pending' ? 'amber' : approvalStatus === 'disapproved' ? 'rose' : 'slate'

                return (
                  <Card key={team._id} className="flex flex-col gap-3">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <TeamIdPill teamId={team.teamId} />
                        <div className="font-syne font-bold text-white text-base mt-1.5">{team.name}</div>
                      </div>
                      <SectionChip section={team.section} />
                    </div>

                    {/* Course */}
                    <div className="flex items-center gap-2">
                      <CourseTag code={team.courseId?.code} />
                      <span className="text-sm text-slate-400">{team.courseId?.name}</span>
                    </div>

                    {/* Project */}
                    <div className="text-sm text-slate-300 italic">{team.project?.title}</div>

                    {/* Members */}
                    <div className="flex gap-1.5 flex-wrap">
                      {team.members?.map(m => (
                        <div key={m._id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs" style={{ background: '#0d2b54' }}>
                          <div className="w-4 h-4 rounded-full flex items-center justify-center font-bold text-white text-xs" style={{ background: '#1e4d8c', fontSize: '9px' }}>{m.name[0]}</div>
                          <span className="text-slate-300">{m.name.split(' ')[0]}</span>
                        </div>
                      ))}
                    </div>

                    {/* Phase report status */}
                    <div className="flex items-center justify-between p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                      <span className="text-xs text-slate-400">Phase {team.currentPhase} Report</span>
                      <Badge color={approvalColor as Parameters<typeof Badge>[0]['color']}>{approvalStatus.replace('_', ' ')}</Badge>
                    </div>

                    {/* Phase timeline */}
                    <PhaseTimeline currentPhase={team.currentPhase} />

                    {/* Actions */}
                    <div className="flex gap-2 mt-1">
                      <a href="/faculty/approvals" className="flex-1">
                        <button className="w-full py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white border transition-colors"
                          style={{ background: 'transparent', borderColor: 'rgba(59,130,246,0.25)' }}>
                          Review Report
                        </button>
                      </a>
                      <a href="/faculty/vivas">
                        <button className="py-2 px-3 rounded-lg text-xs font-semibold text-slate-300 hover:text-white border transition-colors"
                          style={{ background: 'transparent', borderColor: 'rgba(59,130,246,0.25)' }}>
                          Vivas
                        </button>
                      </a>
                    </div>
                  </Card>
                )
              })}
            </div>
          </>
        )}
      </div>
    </>
  )
}
