'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, FormField, Select, Input, LoadingSpinner, Badge, EmptyState, Modal, Alert } from '@/components/ui'

interface Slot { _id: string; date: string; startTime: string; durationMinutes: number; status: string; phase: number; courseId: { _id: string; code: string; name: string }; bookedByTeamId?: { teamId: string; name: string } }
interface Course { _id: string; code: string; name: string }

export default function FacultySlotsPage() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ courseId: '', phase: '2', date: '', slots: [{ startTime: '10:00', durationMinutes: 30 }, { startTime: '10:30', durationMinutes: 30 }] })

  const fetchSlots = () => {
    fetch('/api/faculty/slots').then(r => r.json()).then(d => { if (d.success) setSlots(d.data) }).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchSlots()
    fetch('/api/admin/courses').then(r => r.json()).then(d => { if (d.success) setCourses(d.data) })
  }, [])

  const handleSaveSlots = async () => {
    if (!form.courseId || !form.date) return toast.error('Course and date required')
    setSaving(true)
    try {
      const res = await fetch('/api/faculty/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: form.courseId, phase: form.phase, slots: form.slots.map(s => ({ date: form.date, ...s })) }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(`${d.data.length} slot(s) added!`)
      setShowModal(false)
      fetchSlots()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  const handleDelete = async (slotId: string) => {
    if (!confirm('Delete this slot?')) return
    await fetch(`/api/faculty/slots?slotId=${slotId}`, { method: 'DELETE' })
    toast.success('Slot deleted')
    fetchSlots()
  }

  const addSlotRow = () => setForm(f => ({ ...f, slots: [...f.slots, { startTime: '', durationMinutes: 30 }] }))
  const updateSlotRow = (i: number, key: string, val: string | number) => {
    setForm(f => ({ ...f, slots: f.slots.map((s, idx) => idx === i ? { ...s, [key]: val } : s) }))
  }
  const removeSlotRow = (i: number) => setForm(f => ({ ...f, slots: f.slots.filter((_, idx) => idx !== i) }))

  const available = slots.filter(s => s.status === 'available')
  const booked = slots.filter(s => s.status === 'booked')
  const completed = slots.filter(s => s.status === 'completed')

  const statusColor = (s: string): Parameters<typeof Badge>[0]['color'] =>
    s === 'available' ? 'green' : s === 'booked' ? 'amber' : s === 'completed' ? 'blue' : 'slate'

  return (
    <>
      <Topbar title="Manage Slots" badge={{ label: 'Faculty', color: 'cyan' }} />
      <div className="p-7">
        <SectionHeader title={`My Viva Slots (${slots.length})`}>
          <Button onClick={() => setShowModal(true)}>+ Add Slots</Button>
        </SectionHeader>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: 'Available', count: available.length, color: '#10b981' }, { label: 'Booked', count: booked.length, color: '#f59e0b' }, { label: 'Completed', count: completed.length, color: '#3b82f6' }].map(({ label, count, color }) => (
            <div key={label} className="text-center p-4 rounded-xl border" style={{ background: '#0a1f3d', borderColor: 'rgba(59,130,246,0.15)' }}>
              <div className="font-syne font-bold text-2xl" style={{ color }}>{count}</div>
              <div className="text-xs text-slate-500 mt-1">{label}</div>
            </div>
          ))}
        </div>

        {loading ? <LoadingSpinner /> : slots.length === 0 ? (
          <EmptyState icon="📅" title="No slots yet" subtitle="Add your availability so students can book their viva." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {slots.map(s => (
              <div key={s._id} className="p-4 rounded-xl border transition-all" style={{ background: '#0a1f3d', borderColor: s.status === 'available' ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.15)', opacity: s.status === 'cancelled' ? 0.5 : 1 }}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-syne font-bold text-white text-sm">{s.date}</div>
                    <div className="font-syne font-bold text-2xl" style={{ color: '#3b82f6' }}>{s.startTime}</div>
                  </div>
                  <Badge color={statusColor(s.status)}>{s.status}</Badge>
                </div>
                <div className="text-xs text-slate-500 mb-2">{s.durationMinutes} min · Phase {s.phase} · {s.courseId?.code}</div>
                {s.bookedByTeamId && (
                  <div className="text-xs p-2 rounded-lg mb-2" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#fbbf24' }}>
                    Booked by: {s.bookedByTeamId.teamId}
                  </div>
                )}
                {s.status === 'available' && (
                  <Button variant="danger" size="sm" className="mt-1" onClick={() => handleDelete(s._id)}>Delete</Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Add Availability Slots" onClose={() => setShowModal(false)}>
          <Alert type="info">Students can book these slots for their viva. Add all your available times at once.</Alert>
          <div className="mt-4">
            <FormField label="Course">
              <Select value={form.courseId} onChange={e => setForm(f => ({ ...f, courseId: e.target.value }))}>
                <option value="">Select course...</option>
                {courses.map(c => <option key={c._id} value={c._id}>{c.code} — {c.name}</option>)}
              </Select>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Phase">
                <Select value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value }))}>
                  <option value="1">Phase 1</option>
                  <option value="2">Phase 2</option>
                  <option value="3">Phase 3</option>
                </Select>
              </FormField>
              <FormField label="Date">
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </FormField>
            </div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Time Slots</p>
            <div className="space-y-2 mb-3">
              {form.slots.map((s, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input type="time" value={s.startTime} onChange={e => updateSlotRow(i, 'startTime', e.target.value)} className="flex-1" />
                  <div className="flex items-center gap-1">
                    <Input type="number" value={s.durationMinutes} onChange={e => updateSlotRow(i, 'durationMinutes', Number(e.target.value))} className="w-20" min={10} max={120} />
                    <span className="text-xs text-slate-500 whitespace-nowrap">min</span>
                  </div>
                  {form.slots.length > 1 && (
                    <Button variant="danger" size="sm" onClick={() => removeSlotRow(i)}>−</Button>
                  )}
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={addSlotRow}>+ Add Another Time</Button>
          </div>
          <div className="flex gap-3 justify-end mt-4">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleSaveSlots}>Save Slots</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
