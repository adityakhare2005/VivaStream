'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { StatCard, Card, SectionHeader, Button, LoadingSpinner, Badge, TeamIdPill, CourseTag, EmptyState, Modal, FormField, Select } from '@/components/ui'

interface VivaEntry {
  _id: string
  teamId: { teamId: string; name: string; section: string; courseId: { code: string; name: string } }
  evaluatorId: { name: string; email: string }
  phase: number; status: string
  scheduledDate?: string; completedAt?: string
  grades: { studentId: { name: string; rollNo: string }; marks: number; isAbsent: boolean }[]
}

export default function AdminVivasPage() {
  const [vivas, setVivas] = useState<VivaEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [faculty, setFaculty] = useState<{ _id: string; name: string }[]>([])
  const [rescheduleModal, setRescheduleModal] = useState<{ id: string; teamName: string } | null>(null)
  const [rescheduleForm, setRescheduleForm] = useState({ newEvaluatorId: '', reason: '' })
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  const fetchVivas = () => {
    setLoading(true)
    const q = filterStatus ? `?status=${filterStatus}` : ''
    fetch(`/api/admin/vivas${q}`).then(r => r.json()).then(d => {
      if (d.success) setVivas(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchVivas() }, [filterStatus])
  useEffect(() => { fetch('/api/admin/users?role=faculty').then(r => r.json()).then(d => { if (d.success) setFaculty(d.data) }) }, [])

  const handleReschedule = async () => {
    if (!rescheduleModal) return
    setSaving(true)
    try {
      const res = await fetch('/api/admin/vivas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluationId: rescheduleModal.id, ...rescheduleForm }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Viva rescheduled!')
      setRescheduleModal(null)
      fetchVivas()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  const stats = {
    completed: vivas.filter(v => v.status === 'completed').length,
    scheduled: vivas.filter(v => v.status === 'scheduled').length,
    pending: vivas.filter(v => v.status === 'pending').length,
    inProgress: vivas.filter(v => v.status === 'in_progress').length,
  }

  const statusColor = (s: string): Parameters<typeof Badge>[0]['color'] =>
    s === 'completed' ? 'green' : s === 'scheduled' ? 'blue' : s === 'in_progress' ? 'cyan' : s === 'rescheduled' ? 'amber' : 'slate'

  return (
    <>
      <Topbar title="Viva Status" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard icon="✅" value={stats.completed} label="Completed" color="green" />
          <StatCard icon="📅" value={stats.scheduled} label="Scheduled" color="blue" />
          <StatCard icon="▶️" value={stats.inProgress} label="In Progress" color="cyan" />
          <StatCard icon="⏳" value={stats.pending} label="Pending" color="amber" />
        </div>

        <Card className="mb-5">
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">Filter by status:</span>
            {['', 'pending', 'scheduled', 'in_progress', 'completed', 'rescheduled'].map(s => (
              <button key={s}
                onClick={() => setFilterStatus(s)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border"
                style={{
                  background: filterStatus === s ? 'rgba(59,130,246,0.2)' : 'transparent',
                  borderColor: filterStatus === s ? 'rgba(59,130,246,0.4)' : 'rgba(59,130,246,0.15)',
                  color: filterStatus === s ? '#60a5fa' : '#64748b',
                }}>
                {s || 'All'}
              </button>
            ))}
          </div>
        </Card>

        <SectionHeader title={`Evaluations (${vivas.length})`} />

        {loading ? <LoadingSpinner /> : vivas.length === 0 ? (
          <EmptyState icon="📋" title="No evaluations found" subtitle="Assign evaluators to teams first." />
        ) : (
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
                    {['Team', 'Course', 'Phase', 'Evaluator', 'Date', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vivas.map(v => (
                    <tr key={v._id} className="border-b hover:bg-blue-950/20 transition-colors" style={{ borderColor: 'rgba(59,130,246,0.06)' }}>
                      <td className="px-4 py-3">
                        <div><TeamIdPill teamId={v.teamId?.teamId} /></div>
                        <div className="text-xs text-slate-400 mt-1">{v.teamId?.name}</div>
                      </td>
                      <td className="px-4 py-3"><CourseTag code={v.teamId?.courseId?.code} /></td>
                      <td className="px-4 py-3"><Badge color="violet">Phase {v.phase}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="text-white text-sm">{v.evaluatorId?.name}</div>
                        <div className="text-xs text-slate-500">{v.evaluatorId?.email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">
                        {v.scheduledDate ? new Date(v.scheduledDate).toLocaleDateString() : v.completedAt ? new Date(v.completedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3"><Badge color={statusColor(v.status)}>{v.status.replace('_', ' ')}</Badge></td>
                      <td className="px-4 py-3">
                        <Button variant="warning" size="sm"
                          onClick={() => { setRescheduleModal({ id: v._id, teamName: v.teamId?.name }); setRescheduleForm({ newEvaluatorId: '', reason: '' }) }}>
                          Reschedule
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {rescheduleModal && (
        <Modal title={`Reschedule — ${rescheduleModal.teamName}`} onClose={() => setRescheduleModal(null)}>
          <FormField label="New Evaluator (optional)">
            <Select value={rescheduleForm.newEvaluatorId} onChange={e => setRescheduleForm(f => ({ ...f, newEvaluatorId: e.target.value }))}>
              <option value="">Keep current evaluator</option>
              {faculty.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Reason">
            <textarea
              value={rescheduleForm.reason}
              onChange={e => setRescheduleForm(f => ({ ...f, reason: e.target.value }))}
              placeholder="e.g. Evaluator unavailable, student absent..."
              className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-3.5 py-2.5 text-white text-sm outline-none focus:border-blue-500 min-h-20 resize-y"
            />
          </FormField>
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setRescheduleModal(null)}>Cancel</Button>
            <Button loading={saving} variant="warning" onClick={handleReschedule}>Reschedule</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
