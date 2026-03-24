import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Team from '@/models/Team'
import Course from '@/models/Course'
import Project from '@/models/Project'
import User from '@/models/User'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import { generateTeamId } from '@/lib/team-id'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  const section = searchParams.get('section')

  const filter: Record<string, unknown> = { isActive: true }
  if (courseId) filter.courseId = new mongoose.Types.ObjectId(courseId)
  if (section) filter.section = section.toUpperCase()

  const teams = await Team.find(filter)
    .populate('courseId', 'code name semester academicYear')
    .populate('members', 'name email rollNo section')
    .populate('mentorId', 'name email employeeId')
    .sort({ teamId: 1 })
    .lean()

  return successResponse(teams)
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const body = await request.json()
  const { name, courseId, section, memberIds, mentorId, projectTitle, projectDescription } = body

  if (!name || !courseId || !section || !memberIds?.length || !mentorId) {
    return errorResponse('name, courseId, section, memberIds, mentorId are required')
  }
  if (memberIds.length < 3 || memberIds.length > 4) {
    return errorResponse('Team must have 3 or 4 members')
  }

  // Check mentor != evaluator constraint (handled at eval assignment)
  const course = await Course.findById(courseId)
  if (!course) return errorResponse('Course not found', 404)

  // Generate team number
  const teamCount = await Team.countDocuments({ courseId, isActive: true })
  const teamNumber = teamCount + 101 // start from T101
  const teamId = generateTeamId(course.code, course.semester, teamNumber, course.academicYear)

  const team = await Team.create({
    teamId, name, courseId, section: section.toUpperCase(),
    members: memberIds, mentorId, currentPhase: 1,
  })

  // Create project
  await Project.create({
    teamId: team._id,
    title: projectTitle || `${name} Project`,
    description: projectDescription || '',
  })

  const populated = await Team.findById(team._id)
    .populate('courseId', 'code name semester')
    .populate('members', 'name email rollNo section')
    .populate('mentorId', 'name email')
    .lean()

  return successResponse(populated, 201)
}
