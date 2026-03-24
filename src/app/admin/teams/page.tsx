'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, Modal, FormField, Input, Select, LoadingSpinner, TeamIdPill, CourseTag, SectionChip, PhaseTimeline, Badge, EmptyState } from '@/components/ui'

interface Team {
  _id: string; teamId: string; name: string; section: string; currentPhase: number
  courseId: { _id: string; code: string; name: string; semester: string }
  members: { _id: string; name: string; rollNo: string; section: string }[]
  mentorId: { _id: string; name: string; email: string }
}

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [courses, setCourses] = useState<{ _id: string; code: string; name: string }[]>([])
  const [faculty, setFaculty] = useState<{ _id: string; name: string; email: string }[]>([])
  const [students, setStudents] = useState<{ _id: string; name: string; rollNo: string; section: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [viewTeam, setViewTeam] = useState<Team | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', courseId: '', section: '', memberIds: [] as string[], mentorId: '', projectTitle: '' })

  const fetchData = async () => {
    const [teamsRes, coursesRes, facultyRes, studentsRes] = await Promise.all([
      fetch('/api/admin/teams').then(r => r.json()),
      fetch('/api/admin/courses').then(r => r.json()),
      fetch('/api/admin/users?role=faculty').then(r => r.json()),
      fetch('/api/admin/users?role=student').then(r => r.json()),
    ])
    if (teamsRes.success) setTeams(teamsRes.data)
    if (coursesRes.success) setCourses(coursesRes.data)
    if (facultyRes.success) setFaculty(facultyRes.data)
    if (studentsRes.success) setStudents(studentsRes.data)
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  const handleCreate = async () => {
    if (!form.name || !form.courseId || !form.section || form.memberIds.length < 3 || !form.mentorId) {
      return toast.error('All fields required. Team needs 3-4 members.')
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/teams', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(`Team ${d.data.teamId} created!`)
      setShowModal(false)
      fetchData()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  const toggleMember = (id: string) => {
    setForm(f => ({
      ...f,
      memberIds: f.memberIds.includes(id) ? f.memberIds.filter(m => m !== id) : f.memberIds.length < 4 ? [...f.memberIds, id] : f.memberIds,
    }))
  }

  return (
    <>
      <Topbar title={`Teams (${teams.length})`} badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <SectionHeader title="All Teams">
          <Button onClick={() => setShowModal(true)}>+ Create Team</Button>
        </SectionHeader>

        {loading ? <LoadingSpinner /> : teams.length === 0 ? (
          <EmptyState icon="👥" title="No teams yet" subtitle="Import from CSV or create teams manually." />
        ) : (
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
                    {['Team ID', 'Name', 'Course', 'Sec', 'Members', 'Mentor', 'Phase', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {teams.map(t => (
                    <tr key={t._id} className="border-b hover:bg-blue-950/20 transition-colors" style={{ borderColor: 'rgba(59,130,246,0.06)' }}>
                      <td className="px-4 py-3"><TeamIdPill teamId={t.teamId} /></td>
                      <td className="px-4 py-3 font-semibold text-white">{t.name}</td>
                      <td className="px-4 py-3"><CourseTag code={t.courseId?.code} /></td>
                      <td className="px-4 py-3"><SectionChip section={t.section} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {t.members?.map(m => (
                            <div key={m._id} title={m.name} className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#1e4d8c' }}>
                              {m.name[0]}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-xs">{t.mentorId?.name}</td>
                      <td className="px-4 py-3"><PhaseTimeline currentPhase={t.currentPhase} /></td>
                      <td className="px-4 py-3">
                        <Button variant="outline" size="sm" onClick={() => setViewTeam(t)}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {showModal && (
        <Modal title="Create Team" onClose={() => setShowModal(false)} wide>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Team Name"><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. WebForge" /></FormField>
            <FormField label="Section"><Input value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value.toUpperCase() }))} placeholder="A" maxLength={3} /></FormField>
          </div>
          <FormField label="Course">
            <Select value={form.courseId} onChange={e => setForm(f => ({ ...f, courseId: e.target.value }))}>
              <option value="">Select course...</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Mentor (Faculty)">
            <Select value={form.mentorId} onChange={e => setForm(f => ({ ...f, mentorId: e.target.value }))}>
              <option value="">Select mentor...</option>
              {faculty.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
            </Select>
          </FormField>
          <FormField label={`Select Members (3–4) — ${form.memberIds.length} selected`}>
            <div className="max-h-48 overflow-y-auto space-y-1 rounded-lg p-2" style={{ background: '#020b18', border: '1px solid rgba(59,130,246,0.2)' }}>
              {students.map(s => (
                <label key={s._id} className="flex items-center gap-2.5 px-2 py-1.5 rounded cursor-pointer hover:bg-navy-800 text-sm">
                  <input type="checkbox" checked={form.memberIds.includes(s._id)} onChange={() => toggleMember(s._id)} className="accent-blue-500 w-3.5 h-3.5" />
                  <span className="text-white">{s.name}</span>
                  <span className="text-slate-500 text-xs">{s.rollNo}</span>
                  <span className="ml-auto text-xs text-cyan-500">Sec {s.section}</span>
                </label>
              ))}
              {students.length === 0 && <p className="text-slate-500 text-xs p-2">No students. Add students first.</p>}
            </div>
          </FormField>
          <FormField label="Project Title (optional)">
            <Input value={form.projectTitle} onChange={e => setForm(f => ({ ...f, projectTitle: e.target.value }))} placeholder="e.g. Real-time Collaboration Platform" />
          </FormField>
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleCreate}>Create Team</Button>
          </div>
        </Modal>
      )}

      {viewTeam && (
        <Modal title={`Team: ${viewTeam.teamId}`} onClose={() => setViewTeam(null)}>
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <CourseTag code={viewTeam.courseId?.code} />
              <span className="font-syne font-bold text-white">{viewTeam.name}</span>
              <SectionChip section={viewTeam.section} />
              <Badge color="violet">Phase {viewTeam.currentPhase}</Badge>
            </div>
            <div className="p-3 rounded-lg text-sm" style={{ background: '#0d2b54' }}>
              <div className="text-xs text-slate-500 mb-1">Mentor</div>
              <div className="font-medium text-white">{viewTeam.mentorId?.name}</div>
              <div className="text-xs text-slate-400">{viewTeam.mentorId?.email}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Members</div>
              {viewTeam.members?.map(m => (
                <div key={m._id} className="flex items-center gap-3 p-2.5 rounded-lg mb-1.5" style={{ background: '#0d2b54' }}>
                  <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white" style={{ background: '#1e4d8c' }}>{m.name[0]}</div>
                  <div>
                    <div className="text-sm font-medium text-white">{m.name}</div>
                    <div className="text-xs text-slate-400">{m.rollNo} · Sec {m.section}</div>
                  </div>
                </div>
              ))}
            </div>
            <PhaseTimeline currentPhase={viewTeam.currentPhase} />
          </div>
        </Modal>
      )}
    </>
  )
}
