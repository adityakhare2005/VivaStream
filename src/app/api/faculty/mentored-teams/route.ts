import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Team from '@/models/Team'
import Project from '@/models/Project'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { user } = auth

  const teams = await Team.find({ mentorId: user.userId, isActive: true })
    .populate('courseId', 'code name semester academicYear')
    .populate('members', 'name email rollNo section')
    .sort({ teamId: 1 })
    .lean()

  // Attach project & phase submission info
  const enriched = await Promise.all(
    teams.map(async (team) => {
      const project = await Project.findOne({ teamId: team._id }).lean()
      const evaluations = await Evaluation.find({ teamId: team._id })
        .populate('evaluatorId', 'name')
        .lean()
      return { ...team, project, evaluations }
    })
  )

  return successResponse(enriched)
}
