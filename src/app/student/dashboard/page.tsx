'use client'

import { useEffect, useState } from 'react'
import Topbar from '@/components/shared/Topbar'
import { Card, LoadingSpinner, TeamIdPill, CourseTag, SectionChip, PhaseTimeline, Badge, Alert } from '@/components/ui'

interface TeamData {
  team: { _id: string; teamId: string; name: string; section: string; currentPhase: number; courseId: { code: string; name: string; semester: string }; members: { _id: string; name: string; rollNo: string }[]; mentorId: { name: string; email: string } }
  project: { title: string; description: string; phases: { phase: number; mentorApprovalStatus: string; mentorRemarks: string; files: unknown[] }[] }
  evaluation: { phase: number; status: string; evaluatorId: { name: string } } | null
  bookedSlot: { date: string; startTime: string; durationMinutes: number } | null
}

export default function StudentDashboard() {
  const [data, setData] = useState<TeamData | null>(null)
  const [loading, setLoading] = useState(true)
  const [myId, setMyId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/student/team').then(r => r.json()),
      fetch('/api/auth/me').then(r => r.json()),
    ]).then(([teamRes, meRes]) => {
      if (teamRes.success) setData(teamRes.data)
      if (meRes.success) setMyId(meRes.data._id)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <><Topbar title="Dashboard" badge={{ label: 'Student', color: 'green' }} /><LoadingSpinner /></>

  if (!data?.team) {
    return (
      <>
        <Topbar title="Dashboard" badge={{ label: 'Student', color: 'green' }} />
        <div className="p-7">
          <Alert type="warning">You are not assigned to any team yet. Please contact your administrator.</Alert>
        </div>
      </>
    )
  }

  const { team, project, evaluation, bookedSlot } = data
  const currentPhaseData = project?.phases?.find(p => p.phase === team.currentPhase)
  const approvalStatus = currentPhaseData?.mentorApprovalStatus || 'not_submitted'
  const approvalColor = approvalStatus === 'approved' ? 'green' : approvalStatus === 'pending' ? 'amber' : approvalStatus === 'disapproved' ? 'rose' : 'slate'

  return (
    <>
      <Topbar title="My Dashboard" badge={{ label: 'Student', color: 'green' }} />
      <div className="p-7 space-y-5 animate-fade-in-up">
        {/* Team & Phase Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">My Team</div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <TeamIdPill teamId={team.teamId} />
              <SectionChip section={team.section} />
            </div>
            <div className="font-syne font-bold text-white text-xl mb-1">{team.name}</div>
            <div className="text-sm text-slate-400 italic mb-3">{project?.title}</div>
            <div className="flex gap-1.5 flex-wrap">
              {team.members?.map(m => (
                <div key={m._id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border"
                  style={{
                    background: m._id === myId ? 'rgba(59,130,246,0.12)' : '#0d2b54',
                    borderColor: m._id === myId ? 'rgba(59,130,246,0.3)' : 'transparent',
                    color: m._id === myId ? '#93c5fd' : '#cbd5e1',
                  }}>
                  <div className="w-4 h-4 rounded-full flex items-center justify-center font-bold text-white" style={{ background: '#1e4d8c', fontSize: '9px' }}>{m.name[0]}</div>
                  {m.name.split(' ')[0]}
                  {m._id === myId && ' (You)'}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Semester Progress</div>
            <div className="flex items-center gap-2 mb-4">
              <CourseTag code={team.courseId?.code} />
              <span className="text-sm text-slate-300">{team.courseId?.name}</span>
            </div>
            <PhaseTimeline currentPhase={team.currentPhase} />
            <div className="mt-4 p-3 rounded-lg" style={{ background: '#0d2b54' }}>
              <div className="text-xs text-slate-500 mb-1">Current Phase</div>
              <div className="font-syne font-bold text-blue-400 text-base">Phase {team.currentPhase} — Evaluation Active</div>
            </div>
          </Card>
        </div>

        {/* Status Cards Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Report Status */}
          <Card>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Phase {team.currentPhase} Report</div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-300">Submission Status</span>
              <Badge color={approvalColor as Parameters<typeof Badge>[0]['color']}>{approvalStatus.replace('_', ' ')}</Badge>
            </div>
            {approvalStatus === 'disapproved' && (
              <Alert type="error">Mentor disapproved: &quot;{currentPhaseData?.mentorRemarks || 'Please revise and resubmit'}&quot;</Alert>
            )}
            {approvalStatus === 'approved' && <Alert type="success">Mentor approved your report!</Alert>}
            {(approvalStatus === 'not_submitted' || approvalStatus === 'disapproved') && (
              <a href="/student/submit" className="block mt-3">
                <button className="w-full py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors">
                  📤 Submit Files
                </button>
              </a>
            )}
            {approvalStatus === 'pending' && <Alert type="info">Waiting for mentor review.</Alert>}
          </Card>

          {/* Viva Slot */}
          <Card>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Viva Details</div>
            {bookedSlot ? (
              <div>
                <div className="font-syne font-bold text-white text-lg">{bookedSlot.date}</div>
                <div className="font-syne font-bold text-2xl mt-1" style={{ color: '#3b82f6' }}>{(bookedSlot as {timeSlot?: string; startTime?: string}).timeSlot || (bookedSlot as {timeSlot?: string; startTime?: string}).startTime}</div>
                <div className="mt-3 flex items-center gap-2 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                  <span>📍</span>
                  <span className="text-sm font-semibold text-white">{(bookedSlot as {venue?: string}).venue || 'Venue TBD'}</span>
                </div>
                {evaluation?.evaluatorId && (
                  <div className="flex items-center gap-2 mt-2 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                    <span>👨‍🏫</span>
                    <span className="text-sm text-slate-300">{(evaluation.evaluatorId as {name: string}).name}</span>
                  </div>
                )}
              </div>
            ) : evaluation ? (
              <div>
                {(evaluation as {scheduledDate?: string}).scheduledDate ? (
                  <div>
                    <div className="font-syne font-bold text-white">{(evaluation as {scheduledDate?: string}).scheduledDate}</div>
                    <div className="font-syne font-bold text-xl mt-1" style={{ color: '#3b82f6' }}>{(evaluation as {scheduledTimeSlot?: string}).scheduledTimeSlot}</div>
                    <div className="mt-3 flex items-center gap-2 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                      <span>📍</span>
                      <span className="text-sm font-semibold text-white">{(evaluation as {venue?: string}).venue || 'Venue TBD'}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                      <span>👨‍🏫</span>
                      <span className="text-sm text-slate-300">{(evaluation.evaluatorId as {name: string})?.name}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="text-3xl mb-2 opacity-30">📅</div>
                    <div className="text-slate-400 text-sm">Evaluator assigned</div>
                    <div className="text-slate-500 text-xs mt-1">Date & venue will appear here once confirmed</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="text-3xl mb-2 opacity-30">📅</div>
                <div className="text-slate-500 text-sm">No evaluator assigned yet</div>
              </div>
            )}
          </Card>

          {/* Mentor */}
          <Card>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">My Mentor</div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center font-syne font-bold text-white text-lg"
                style={{ background: 'linear-gradient(135deg,#06b6d4,#0284c7)' }}>
                {team.mentorId?.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <div className="font-semibold text-white">{team.mentorId?.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{team.mentorId?.email}</div>
                <Badge color="cyan">Faculty Mentor</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
