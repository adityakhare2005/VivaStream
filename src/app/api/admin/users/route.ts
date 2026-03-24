import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import User from '@/models/User'
import Team from '@/models/Team'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const role = searchParams.get('role')

  const filter: Record<string, unknown> = {}
  if (role) filter.role = role

  const users = await User.find(filter).select('-password').sort({ name: 1 }).lean()

  // Enrich with team/assignment info
  const enriched = await Promise.all(
    users.map(async (u) => {
      if (u.role === 'student') {
        const team = await Team.findOne({ members: u._id, isActive: true })
          .populate('courseId', 'code name')
          .lean()
        return { ...u, team: team || null }
      }
      if (u.role === 'faculty') {
        const mentoring = await Team.countDocuments({ mentorId: u._id, isActive: true })
        const evaluating = await Evaluation.countDocuments({ evaluatorId: u._id, status: { $ne: 'completed' } })
        return { ...u, mentoring, evaluating }
      }
      return u
    })
  )

  return successResponse(enriched)
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const body = await request.json()
  const { name, email, password, role, rollNo, section, department, employeeId } = body

  if (!name || !email || !password || !role) {
    return errorResponse('name, email, password, role required')
  }

  const existing = await User.findOne({ email: email.toLowerCase() })
  if (existing) return errorResponse('Email already registered', 409)

  const user = await User.create({
    name, email: email.toLowerCase(), password, role,
    ...(role === 'student' ? { rollNo, section, department: department || 'CSE' } : {}),
    ...(role === 'faculty' ? { employeeId, department: department || 'CSE' } : {}),
  })

  return successResponse({ _id: user._id, name: user.name, email: user.email, role: user.role }, 201)
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')
  if (!userId) return errorResponse('userId required')

  await User.findByIdAndDelete(userId)
  return successResponse({ message: 'User deleted' })
}
