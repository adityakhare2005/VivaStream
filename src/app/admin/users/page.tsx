'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, Modal, FormField, Input, Select, LoadingSpinner, Badge, SectionChip, TeamIdPill, EmptyState } from '@/components/ui'

type RoleFilter = 'all' | 'student' | 'faculty'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Record<string, unknown>[]>([])
  const [filter, setFilter] = useState<RoleFilter>('all')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', rollNo: '', section: '', department: 'CSE', employeeId: '' })

  const fetchUsers = (role: RoleFilter = 'all') => {
    setLoading(true)
    const q = role !== 'all' ? `?role=${role}` : ''
    fetch(`/api/admin/users${q}`).then(r => r.json()).then(d => {
      if (d.success) setUsers(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers(filter) }, [filter])

  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password || !form.role) return toast.error('All required fields must be filled')
    setSaving(true)
    try {
      const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(`User ${form.name} added!`)
      setShowModal(false)
      fetchUsers(filter)
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setSaving(false) }
  }

  const handleDelete = async (userId: string, name: string) => {
    if (!confirm(`Remove user ${name}? This cannot be undone.`)) return
    await fetch(`/api/admin/users?userId=${userId}`, { method: 'DELETE' })
    toast.success(`${name} removed`)
    fetchUsers(filter)
  }

  const tabs: { key: RoleFilter; label: string }[] = [
    { key: 'all', label: 'All Users' },
    { key: 'student', label: 'Students' },
    { key: 'faculty', label: 'Faculty' },
  ]

  return (
    <>
      <Topbar title="User Management" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <SectionHeader title={`Users (${users.length})`}>
          <Button onClick={() => setShowModal(true)}>+ Add User</Button>
        </SectionHeader>

        {/* Tabs */}
        <div className="flex gap-1 mb-5 border-b" style={{ borderColor: 'rgba(59,130,246,0.12)' }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setFilter(t.key)}
              className="px-4 py-2.5 text-sm font-medium transition-colors border-b-2"
              style={{ color: filter === t.key ? '#60a5fa' : '#64748b', borderBottomColor: filter === t.key ? '#3b82f6' : 'transparent', marginBottom: '-1px' }}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? <LoadingSpinner /> : users.length === 0 ? (
          <EmptyState icon="👤" title="No users found" />
        ) : (
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
                    {['Name', 'Email', 'Role', ...(filter !== 'faculty' ? ['Roll No', 'Section', 'Team'] : ['Mentoring', 'Evaluating']), 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u: Record<string, unknown>) => (
                    <tr key={u._id as string} className="border-b hover:bg-blue-950/20 transition-colors" style={{ borderColor: 'rgba(59,130,246,0.06)' }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs text-white"
                            style={{ background: (u.role as string) === 'faculty' ? 'linear-gradient(135deg,#06b6d4,#0284c7)' : 'linear-gradient(135deg,#10b981,#059669)' }}>
                            {(u.name as string)[0]}
                          </div>
                          <span className="font-medium text-white">{u.name as string}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{u.email as string}</td>
                      <td className="px-4 py-3"><Badge color={(u.role as string) === 'faculty' ? 'cyan' : 'green'}>{u.role as string}</Badge></td>
                      {(u.role as string) === 'student' ? <>
                        <td className="px-4 py-3 text-slate-300 text-xs">{u.rollNo as string || '—'}</td>
                        <td className="px-4 py-3">{u.section ? <SectionChip section={u.section as string} /> : '—'}</td>
                        <td className="px-4 py-3">{(u.team as { teamId?: string }) ? <TeamIdPill teamId={(u.team as { teamId: string }).teamId} /> : <span className="text-slate-600 text-xs">Unassigned</span>}</td>
                      </> : <>
                        <td className="px-4 py-3 text-slate-300 text-sm">{u.mentoring as number ?? 0} teams</td>
                        <td className="px-4 py-3 text-slate-300 text-sm">{u.evaluating as number ?? 0} active</td>
                      </>}
                      <td className="px-4 py-3">
                        <Button variant="danger" size="sm" onClick={() => handleDelete(u._id as string, u.name as string)}>Remove</Button>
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
        <Modal title="Add User" onClose={() => setShowModal(false)}>
          <FormField label="Full Name"><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" /></FormField>
          <FormField label="Email"><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="name@university.edu" /></FormField>
          <FormField label="Password"><Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Temporary password (min 6 chars)" /></FormField>
          <FormField label="Role">
            <Select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
            </Select>
          </FormField>
          {form.role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Roll No"><Input value={form.rollNo} onChange={e => setForm(f => ({ ...f, rollNo: e.target.value }))} placeholder="7-digit" maxLength={7} /></FormField>
              <FormField label="Section"><Input value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value.toUpperCase() }))} placeholder="A" maxLength={3} /></FormField>
            </div>
          )}
          {form.role === 'faculty' && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Employee ID"><Input value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))} placeholder="EMP001" /></FormField>
              <FormField label="Department"><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="CSE" /></FormField>
            </div>
          )}
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleCreate}>Add User</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
