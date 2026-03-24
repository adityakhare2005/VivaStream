import { NextRequest } from 'next/server'
import { verifyToken, JWTPayload } from './jwt'

export async function getAuthUser(request: NextRequest): Promise<JWTPayload | null> {
  const token = request.cookies.get('vivastream_token')?.value
  if (!token) return null
  return await verifyToken(token)
}

export async function requireAuth(
  request: NextRequest,
  allowedRoles?: string[]
): Promise<{ user: JWTPayload } | { error: string; status: number }> {
  const user = await getAuthUser(request)
  if (!user) return { error: 'Not authenticated', status: 401 }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: 'Forbidden: insufficient permissions', status: 403 }
  }
  return { user }
}
