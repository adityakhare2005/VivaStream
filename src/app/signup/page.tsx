'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function SignupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'student',
    rollNo: '', section: '', department: 'CSE', employeeId: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Signup failed')
      toast.success('Account created! Please sign in.')
      router.push('/login')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-950 px-4 py-8"
      style={{ background: 'radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.08) 0%, transparent 60%), #020b18' }}>
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="font-syne text-4xl font-extrabold"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            VivaStream
          </h1>
          <p className="text-slate-400 text-sm mt-2 tracking-widest uppercase">Create Account</p>
        </div>

        <div className="bg-navy-800 border border-blue-900/30 rounded-2xl p-8"
          style={{ boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                <input type="text" required value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Dr. / Prof. / Full Name"
                  className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email</label>
                <input type="email" required value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="name@university.edu"
                  className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
                <input type="password" required minLength={6} value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Min. 6 characters"
                  className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Role</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors">
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                </select>
              </div>

              {form.role === 'student' && <>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Roll No (7 digits)</label>
                  <input type="text" value={form.rollNo}
                    onChange={e => setForm(f => ({ ...f, rollNo: e.target.value }))}
                    placeholder="2200156"
                    maxLength={7}
                    className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Section</label>
                  <input type="text" value={form.section}
                    onChange={e => setForm(f => ({ ...f, section: e.target.value.toUpperCase() }))}
                    placeholder="A"
                    maxLength={3}
                    className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
                </div>
              </>}

              {form.role === 'faculty' && <>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Employee ID</label>
                  <input type="text" value={form.employeeId}
                    onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
                    placeholder="EMP001"
                    className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
                  <input type="text" value={form.department}
                    onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                    placeholder="CSE"
                    className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors" />
                </div>
              </>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg font-semibold text-sm bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors text-white mt-2">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <span className="text-sm text-slate-500">
              Already have an account?{' '}
              <Link href="/login" className="text-blue-400 hover:text-blue-300 transition-colors">Sign in</Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
