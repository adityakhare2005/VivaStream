import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public routes - no auth needed
  const publicPaths = ['/login', '/signup', '/']
  if (publicPaths.some(p => pathname === p || pathname.startsWith('/api/auth'))) {
    return NextResponse.next()
  }

  const token = request.cookies.get('vivastream_token')?.value

  // Not logged in - redirect to login
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const user = await verifyToken(token)

  if (!user) {
    const response = NextResponse.redirect(new URL('/login', request.url))
    response.cookies.delete('vivastream_token')
    return response
  }

  // Role-based route protection
  if (pathname.startsWith('/admin') && user.role !== 'admin') {
    return NextResponse.redirect(new URL(`/${user.role}`, request.url))
  }
  if (pathname.startsWith('/faculty') && user.role !== 'faculty') {
    return NextResponse.redirect(new URL(`/${user.role}`, request.url))
  }
  if (pathname.startsWith('/student') && user.role !== 'student') {
    return NextResponse.redirect(new URL(`/${user.role}`, request.url))
  }

  // Redirect root of role area if needed
  if (pathname === '/admin') return NextResponse.redirect(new URL('/admin/dashboard', request.url))
  if (pathname === '/faculty') return NextResponse.redirect(new URL('/faculty/mentoring', request.url))
  if (pathname === '/student') return NextResponse.redirect(new URL('/student/dashboard', request.url))

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/faculty/:path*',
    '/student/:path*',
    '/api/admin/:path*',
    '/api/faculty/:path*',
    '/api/student/:path*',
  ],
}
