'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, Modal, FormField, Input, Select, LoadingSpinner, CourseTag, Badge } from '@/components/ui'

interface Course {
  _id: string; code: string; name: string; semester: string
  semesterNum: number; academicYear: string; department: string
  teamCount?: number
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', semesterNum: '6', academicYear: new Date().getFullYear().toString(), department: 'CSE' })

  const fetchCourses = () => {
    fetch('/api/admin/courses').then(r => r.json()).then(d => {
      if (d.success) setCourses(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchCourses() }, [])

  const handleCreate = async () => {
    if (!form.code || !form.name || !form.semesterNum) return toast.error('All fields required')
    setSaving(true)
    try {
      const res = await fetch('/api/admin/courses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Course created!')
      setShowModal(false)
      fetchCourses()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  return (
    <>
      <Topbar title="Courses & Semesters" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <SectionHeader title={`All Courses (${courses.length})`}>
          <Button onClick={() => setShowModal(true)}>+ Add Course</Button>
        </SectionHeader>

        {loading ? <LoadingSpinner /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map(c => (
              <Card key={c._id}>
                <div className="flex items-center justify-between mb-3">
                  <CourseTag code={c.code} />
                  <Badge color="blue">Sem {c.semester}</Badge>
                </div>
                <div className="font-syne font-bold text-white text-base mb-1">{c.name}</div>
                <div className="text-sm text-slate-400 mb-4">AY {c.academicYear} · {c.department}</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: c.teamCount ?? 0, lbl: 'Teams' },
                    { val: 3, lbl: 'Phases' },
                    { val: c.semesterNum, lbl: 'Semester' },
                  ].map(({ val, lbl }) => (
                    <div key={lbl} className="text-center py-2 rounded-lg" style={{ background: '#0d2b54' }}>
                      <div className="font-syne font-bold text-lg text-white">{val}</div>
                      <div className="text-xs text-slate-500">{lbl}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-4">
                  <a href={`/admin/teams?courseId=${c._id}`} className="flex-1">
                    <Button variant="outline" className="w-full justify-center text-xs">View Teams</Button>
                  </a>
                  <a href={`/admin/assign-evaluators?courseId=${c._id}`}>
                    <Button variant="outline" className="text-xs">Assign</Button>
                  </a>
                </div>
              </Card>
            ))}
            {courses.length === 0 && (
              <div className="col-span-3 text-center py-16 text-slate-500">
                No courses yet. Click &quot;Add Course&quot; to get started.
              </div>
            )}
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Add New Course" onClose={() => setShowModal(false)}>
          <FormField label="Course Code (e.g. FS, CD, AI)">
            <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="FS" maxLength={8} />
          </FormField>
          <FormField label="Full Course Name">
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full Stack Development" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Semester Number">
              <Select value={form.semesterNum} onChange={e => setForm(f => ({ ...f, semesterNum: e.target.value }))}>
                {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n}>Semester {n}</option>)}
              </Select>
            </FormField>
            <FormField label="Academic Year">
              <Input value={form.academicYear} onChange={e => setForm(f => ({ ...f, academicYear: e.target.value }))} placeholder="2026" />
            </FormField>
          </div>
          <FormField label="Department">
            <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="CSE" />
          </FormField>
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleCreate}>Create Course</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
