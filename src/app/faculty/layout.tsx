import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/jwt'
import Sidebar from '@/components/shared/Sidebar'

const facultyNav = [
  {
    label: 'Mentoring',
    items: [
      { href: '/faculty/mentoring', icon: '🧑‍🏫', label: 'My Mentored Teams' },
      { href: '/faculty/approvals', icon: '✅', label: 'Report Approvals' },
    ],
  },
  {
    label: 'Evaluation',
    items: [
      { href: '/faculty/vivas', icon: '🎤', label: 'Viva Queue' },
      { href: '/faculty/slots', icon: '🕐', label: 'Manage Slots' },
      { href: '/faculty/grading', icon: '📝', label: 'Grade Teams' },
    ],
  },
]

export default async function FacultyLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies()
  const token = cookieStore.get('vivastream_token')?.value
  if (!token) redirect('/login')
  const user = await verifyToken(token)
  if (!user || user.role !== 'faculty') redirect('/login')

  return (
    <div className="flex min-h-screen">
      <Sidebar role="faculty" userName={user.name} navSections={facultyNav} />
      <main className="ml-64 flex-1 flex flex-col min-h-screen bg-navy-950">{children}</main>
    </div>
  )
}
