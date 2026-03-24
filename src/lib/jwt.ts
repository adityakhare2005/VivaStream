import { SignJWT, jwtVerify } from 'jose'

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'vivastream_super_secret_key_change_this_2024'
)

export interface JWTPayload {
  userId: string
  email: string
  role: 'student' | 'faculty' | 'admin'
  name: string
}

export async function signToken(payload: JWTPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret)
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret)
    return payload as unknown as JWTPayload
  } catch {
    return null
  }
}

export function getTokenFromCookies(cookieString: string): string | null {
  const match = cookieString.match(/vivastream_token=([^;]+)/)
  return match ? match[1] : null
}
