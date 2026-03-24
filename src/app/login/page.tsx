'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      toast.success(`Welcome back, ${data.data.name}!`)
      const role = data.data.role
      if (role === 'admin') router.push('/admin/dashboard')
      else if (role === 'faculty') router.push('/faculty/mentoring')
      else router.push('/student/dashboard')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-950 px-4"
      style={{
        background: 'radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(6,182,212,0.05) 0%, transparent 50%), #020b18'
      }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="font-syne text-4xl font-extrabold"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            VivaStream
          </h1>
          <p className="text-slate-400 text-sm mt-2 tracking-widest uppercase">University Viva Management</p>
        </div>

        <div className="bg-navy-800 border border-blue-900/30 rounded-2xl p-8"
          style={{ boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>
          <h2 className="font-syne text-xl font-bold mb-6">Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@university.edu"
                className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                required
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                className="w-full bg-navy-900 border border-blue-900/30 rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg font-semibold text-sm bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-white"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <Link href="/signup" className="text-blue-400 hover:text-blue-300 transition-colors">
                Sign up
              </Link>
            </span>
          </div>

          {/* Demo credentials */}
          <div className="mt-6 p-4 bg-navy-900 rounded-xl border border-blue-900/20">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-3">Demo Credentials (after seeding)</p>
            <div className="space-y-1 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Admin:</span><span className="text-slate-300">admin@vivastream.edu / admin123</span>
              </div>
              <div className="flex justify-between">
                <span>Faculty:</span><span className="text-slate-300">faculty@vivastream.edu / faculty123</span>
              </div>
              <div className="flex justify-between">
                <span>Student:</span><span className="text-slate-300">student@vivastream.edu / student123</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
