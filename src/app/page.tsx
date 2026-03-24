import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/jwt'

export default async function RootPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('vivastream_token')?.value

  if (!token) {
    redirect('/login')
  }

  const user = await verifyToken(token)
  if (!user) {
    redirect('/login')
  }

  if (user.role === 'admin') redirect('/admin/dashboard')
  if (user.role === 'faculty') redirect('/faculty/mentoring')
  if (user.role === 'student') redirect('/student/dashboard')

  redirect('/login')
}
