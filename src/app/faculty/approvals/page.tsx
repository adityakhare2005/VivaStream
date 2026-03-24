'use client'

import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, LoadingSpinner, TeamIdPill, CourseTag, Badge, Alert, EmptyState } from '@/components/ui'

interface ApprovalItem {
  team: { _id: string; teamId: string; name: string; section: string; currentPhase: number; courseId: { code: string; name: string }; members: { _id: string; name: string; rollNo: string }[] }
  project: { _id: string; title: string }
  currentPhase: number
  phaseSubmission: {
    phase: number; files: { name: string; url: string; type: string; uploadedAt: string }[]
    mentorApprovalStatus: string; mentorRemarks: string
  } | null
}

export default function FacultyApprovalsPage() {
  const [items, setItems] = useState<ApprovalItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const remarkRefs = useRef<Record<string, HTMLTextAreaElement | null>>({})

  const fetchData = () => {
    fetch('/api/faculty/approvals').then(r => r.json()).then(d => {
      if (d.success) setItems(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const handleAction = async (teamId: string, phase: number, action: 'approved' | 'disapproved') => {
    const key = `${teamId}-${phase}`
    setSaving(key)
    const remarks = remarkRefs.current[key]?.value || ''
    try {
      const res = await fetch('/api/faculty/approvals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId, phase, action, remarks }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(`Report ${action}!`)
      fetchData()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(null) }
  }

  return (
    <>
      <Topbar title="Report Approvals" badge={{ label: 'Faculty', color: 'cyan' }} />
      <div className="p-7">
        <SectionHeader title={`Pending Reviews (${items.filter(i => i.phaseSubmission?.mentorApprovalStatus === 'pending').length})`} />

        {loading ? <LoadingSpinner /> : items.length === 0 ? (
          <EmptyState icon="✅" title="No mentored teams" subtitle="You have no teams assigned for mentoring." />
        ) : (
          <div className="space-y-5">
            {items.map(item => {
              const key = `${item.team._id}-${item.currentPhase}`
              const sub = item.phaseSubmission
              const status = sub?.mentorApprovalStatus || 'not_submitted'
              const statusColor = status === 'approved' ? 'green' : status === 'pending' ? 'amber' : status === 'disapproved' ? 'rose' : 'slate'
              const isSaving = saving === key

              return (
                <Card key={item.team._id}>
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <TeamIdPill teamId={item.team.teamId} />
                        <Badge color="violet">Phase {item.currentPhase}</Badge>
                        <CourseTag code={item.team.courseId?.code} />
                      </div>
                      <div className="font-syne font-bold text-white">{item.team.name}</div>
                      <div className="text-sm text-slate-400 mt-0.5 italic">{item.project?.title}</div>
                    </div>
                    <Badge color={statusColor as Parameters<typeof Badge>[0]['color']}>{status.replace('_', ' ')}</Badge>
                  </div>

                  {/* Files */}
                  {sub?.files?.length ? (
                    <div className="mb-4">
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Submitted Files</p>
                      <div className="space-y-2">
                        {sub.files.map((f, i) => (
                          <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: '#0d2b54' }}>
                            <span className="text-xl">{f.type === 'pdf' ? '📄' : '📊'}</span>
                            <div className="flex-1">
                              <div className="text-sm font-medium text-white">{f.name}</div>
                              <div className="text-xs text-slate-500">{new Date(f.uploadedAt).toLocaleDateString()}</div>
                            </div>
                            <a href={f.url} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="sm">View</Button>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Alert type="warning">No files submitted for Phase {item.currentPhase} yet.</Alert>
                  )}

                  {/* Approved state */}
                  {status === 'approved' && (
                    <Alert type="success">Report approved. Students cannot resubmit.</Alert>
                  )}
                  {status === 'approved' && sub?.mentorRemarks && (
                    <div className="mt-2 p-3 rounded-lg text-sm italic" style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', color: '#c4b5fd' }}>
                      Your remarks: &quot;{sub.mentorRemarks}&quot;
                    </div>
                  )}

                  {/* Pending — action buttons */}
                  {status === 'pending' && sub?.files?.length ? (
                    <div className="mt-4">
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1.5">Mentor Remarks (visible to team)</p>
                      <textarea
                        ref={el => { remarkRefs.current[key] = el }}
                        defaultValue={sub.mentorRemarks || ''}
                        placeholder="Add your feedback for the team..."
                        className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-3.5 py-2.5 text-white text-sm outline-none focus:border-blue-500 min-h-20 resize-y mb-3"
                      />
                      <div className="flex gap-3">
                        <Button variant="success" loading={isSaving} onClick={() => handleAction(item.team._id, item.currentPhase, 'approved')}>
                          ✅ Approve Report
                        </Button>
                        <Button variant="danger" loading={isSaving} onClick={() => handleAction(item.team._id, item.currentPhase, 'disapproved')}>
                          ❌ Disapprove
                        </Button>
                      </div>
                    </div>
                  ) : status === 'not_submitted' ? (
                    <Alert type="info">Waiting for the team to submit their Phase {item.currentPhase} report.</Alert>
                  ) : status === 'disapproved' ? (
                    <Alert type="error">Report disapproved. Students can resubmit. Remarks: &quot;{sub?.mentorRemarks}&quot;</Alert>
                  ) : null}
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
