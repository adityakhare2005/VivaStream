import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/jwt'
import Sidebar from '@/components/shared/Sidebar'

const studentNav = [
  {
    label: 'My Project',
    items: [
      { href: '/student/dashboard', icon: '🏠', label: 'Dashboard' },
      { href: '/student/submit', icon: '📁', label: 'Submit Files' },
    ],
  },
  {
    label: 'Viva',
    items: [
      { href: '/student/book-slot', icon: '📅', label: 'Book Slot' },
      { href: '/student/queue', icon: '⏳', label: 'Queue Status' },
    ],
  },
  {
    label: 'Results',
    items: [
      { href: '/student/grades', icon: '🏆', label: 'My Grades' },
    ],
  },
]

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies()
  const token = cookieStore.get('vivastream_token')?.value
  if (!token) redirect('/login')
  const user = await verifyToken(token)
  if (!user || user.role !== 'student') redirect('/login')

  return (
    <div className="flex min-h-screen">
      <Sidebar role="student" userName={user.name} navSections={studentNav} />
      <main className="ml-64 flex-1 flex flex-col min-h-screen bg-navy-950">{children}</main>
    </div>
  )
}
