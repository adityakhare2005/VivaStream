import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Course from '@/models/Course'
import Team from '@/models/Team'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import { toRomanNumeral } from '@/lib/team-id'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const courses = await Course.find({ isActive: true }).lean()

  const coursesWithStats = await Promise.all(
    courses.map(async (c) => {
      const teamCount = await Team.countDocuments({ courseId: c._id, isActive: true })
      return { ...c, teamCount }
    })
  )

  return successResponse(coursesWithStats)
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const body = await request.json()
  const { code, name, semesterNum, academicYear, department } = body

  if (!code || !name || !semesterNum || !academicYear) {
    return errorResponse('code, name, semesterNum, academicYear are required')
  }

  const course = await Course.create({
    code: code.toUpperCase(),
    name,
    semester: toRomanNumeral(Number(semesterNum)),
    semesterNum: Number(semesterNum),
    academicYear,
    department: department || 'CSE',
  })

  return successResponse(course, 201)
}
