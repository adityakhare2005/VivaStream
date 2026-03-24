'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, FormField, Select, LoadingSpinner, Alert, TeamIdPill, CourseTag, Badge, EmptyState, Modal } from '@/components/ui'

interface Course { _id: string; code: string; name: string; semester: string }
interface EvalEntry {
  _id: string
  teamId: { _id: string; teamId: string; name: string; mentorId: string; members: unknown[]; section: string }
  evaluatorId: { _id: string; name: string; email: string } | null
  phase: number
  status: string
}
interface Faculty { _id: string; name: string; email: string }

export default function AdminAssignPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [faculty, setFaculty] = useState<Faculty[]>([])
  const [evaluations, setEvaluations] = useState<EvalEntry[]>([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedPhase, setSelectedPhase] = useState('2')
  const [loading, setLoading] = useState(false)
  const [autoAssigning, setAutoAssigning] = useState(false)
  const [reassignModal, setReassignModal] = useState<{ evalId: string; teamName: string } | null>(null)
  const [newEvaluatorId, setNewEvaluatorId] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/courses').then(r => r.json()),
      fetch('/api/admin/users?role=faculty').then(r => r.json()),
    ]).then(([c, f]) => {
      if (c.success) { setCourses(c.data); if (c.data[0]) setSelectedCourse(c.data[0]._id) }
      if (f.success) setFaculty(f.data)
    })
  }, [])

  const fetchEvaluations = () => {
    if (!selectedCourse) return
    setLoading(true)
    fetch(`/api/admin/assign-evaluators?courseId=${selectedCourse}&phase=${selectedPhase}`)
      .then(r => r.json()).then(d => { if (d.success) setEvaluations(d.data) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchEvaluations() }, [selectedCourse, selectedPhase])

  const handleAutoAssign = async () => {
    if (!selectedCourse) return toast.error('Select a course first')
    setAutoAssigning(true)
    try {
      const res = await fetch('/api/admin/assign-evaluators', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourse, phase: Number(selectedPhase) }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(d.data.message)
      if (d.data.errors?.length) d.data.errors.forEach((e: string) => toast.error(e, { duration: 5000 }))
      fetchEvaluations()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setAutoAssigning(false) }
  }

  const handleReassign = async () => {
    if (!reassignModal || !newEvaluatorId) return toast.error('Select a new evaluator')
    setSaving(true)
    try {
      const res = await fetch('/api/admin/assign-evaluators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: evaluations.find(e => e._id === reassignModal.evalId)?.teamId._id,
          evaluatorId: newEvaluatorId,
          phase: Number(selectedPhase),
          courseId: selectedCourse,
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Evaluator reassigned!')
      setReassignModal(null)
      fetchEvaluations()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  const statusColor = (s: string) => s === 'completed' ? 'green' : s === 'scheduled' ? 'blue' : s === 'in_progress' ? 'cyan' : 'amber'

  return (
    <>
      <Topbar title="Assign Evaluators" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <Alert type="warning">
          <strong>Constraint enforced:</strong> A team&apos;s mentor cannot be the evaluator for the same team. Auto-assign automatically skips mentors.
        </Alert>

        <Card className="mt-5 mb-5">
          <div className="flex items-end gap-4 flex-wrap">
            <div className="flex-1 min-w-40">
              <FormField label="Course">
                <Select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
                </Select>
              </FormField>
            </div>
            <div className="w-36">
              <FormField label="Phase">
                <Select value={selectedPhase} onChange={e => setSelectedPhase(e.target.value)}>
                  <option value="1">Phase 1</option>
                  <option value="2">Phase 2</option>
                  <option value="3">Phase 3</option>
                </Select>
              </FormField>
            </div>
            <div className="mb-4">
              <Button loading={autoAssigning} onClick={handleAutoAssign}>
                ⚡ Auto-Assign All
              </Button>
            </div>
          </div>
        </Card>

        <SectionHeader title={`Phase ${selectedPhase} Assignments (${evaluations.length} teams)`} />

        {loading ? <LoadingSpinner /> : evaluations.length === 0 ? (
          <EmptyState icon="🎯" title="No assignments yet" subtitle={`Click "Auto-Assign All" to randomly assign evaluators for Phase ${selectedPhase}`} />
        ) : (
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
                    {['Team ID', 'Team Name', 'Section', 'Evaluator', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map(ev => (
                    <tr key={ev._id} className="border-b hover:bg-blue-950/20 transition-colors" style={{ borderColor: 'rgba(59,130,246,0.06)' }}>
                      <td className="px-4 py-3"><TeamIdPill teamId={ev.teamId?.teamId} /></td>
                      <td className="px-4 py-3 font-semibold text-white">{ev.teamId?.name}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded" style={{ background: 'rgba(6,182,212,0.1)', color: '#22d3ee' }}>
                          {ev.teamId?.section}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {ev.evaluatorId ? (
                          <div>
                            <div className="text-white font-medium">{ev.evaluatorId.name}</div>
                            <div className="text-xs text-slate-500">{ev.evaluatorId.email}</div>
                          </div>
                        ) : (
                          <Badge color="rose">Unassigned</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3"><Badge color={statusColor(ev.status) as Parameters<typeof Badge>[0]['color']}>{ev.status}</Badge></td>
                      <td className="px-4 py-3">
                        <Button variant="warning" size="sm" onClick={() => { setReassignModal({ evalId: ev._id, teamName: ev.teamId?.name }); setNewEvaluatorId('') }}>
                          Reassign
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

      {reassignModal && (
        <Modal title={`Reassign Evaluator — ${reassignModal.teamName}`} onClose={() => setReassignModal(null)}>
          <Alert type="warning">Reassigning will override the current evaluator. Mentor ≠ evaluator rule still applies.</Alert>
          <FormField label="New Evaluator">
            <Select value={newEvaluatorId} onChange={e => setNewEvaluatorId(e.target.value)}>
              <option value="">Select faculty...</option>
              {faculty.map(f => <option key={f._id} value={f._id}>{f.name} — {f.email}</option>)}
            </Select>
          </FormField>
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setReassignModal(null)}>Cancel</Button>
            <Button loading={saving} onClick={handleReassign}>Reassign</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
