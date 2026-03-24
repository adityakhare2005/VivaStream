import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/jwt'
import Sidebar from '@/components/shared/Sidebar'

const adminNav = [
  {
    label: 'Overview',
    items: [
      { href: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
      { href: '/admin/courses', icon: '📚', label: 'Courses & Semesters' },
    ],
  },
  {
    label: 'Management',
    items: [
      { href: '/admin/teams', icon: '👥', label: 'Teams' },
      { href: '/admin/users', icon: '👤', label: 'Users' },
      { href: '/admin/import', icon: '📤', label: 'Import Teams (CSV)' },
      { href: '/admin/import-evaluators', icon: '📊', label: 'Import Evaluators (Excel)' },
      { href: '/admin/assign-evaluators', icon: '🎯', label: 'Assign Evaluators' },
    ],
  },
  {
    label: 'Evaluation',
    items: [
      { href: '/admin/vivas', icon: '📋', label: 'Viva Status' },
    ],
  },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies()
  const token = cookieStore.get('vivastream_token')?.value
  if (!token) redirect('/login')
  const user = await verifyToken(token)
  if (!user || user.role !== 'admin') redirect('/login')

  return (
    <div className="flex min-h-screen">
      <Sidebar role="admin" userName={user.name} navSections={adminNav} />
      <main className="ml-64 flex-1 flex flex-col min-h-screen bg-navy-950">
        {children}
      </main>
    </div>
  )
}
