import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Project from '@/models/Project'
import Team from '@/models/Team'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

// GET: All teams mentored, with their current-phase submission status
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { user } = auth

  const teams = await Team.find({ mentorId: user.userId, isActive: true })
    .populate('courseId', 'code name semester')
    .populate('members', 'name rollNo section')
    .lean()

  const result = await Promise.all(
    teams.map(async (team) => {
      const project = await Project.findOne({ teamId: team._id }).lean()
      const phaseData = project?.phases.find((p) => p.phase === team.currentPhase)
      return {
        team,
        project: {
          _id: project?._id,
          title: project?.title,
          description: project?.description,
        },
        currentPhase: team.currentPhase,
        phaseSubmission: phaseData || null,
      }
    })
  )

  return successResponse(result)
}

// PATCH: Approve or disapprove a phase report
export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { teamId, phase, action, remarks } = await request.json()
  // action: 'approved' | 'disapproved'

  if (!teamId || !phase || !action) {
    return errorResponse('teamId, phase, action required')
  }
  if (!['approved', 'disapproved'].includes(action)) {
    return errorResponse('action must be approved or disapproved')
  }

  // Verify faculty is mentor for this team
  const team = await Team.findById(teamId)
  if (!team) return errorResponse('Team not found', 404)
  if (team.mentorId.toString() !== auth.user.userId) {
    return errorResponse('You are not the mentor for this team', 403)
  }

  const project = await Project.findOneAndUpdate(
    { teamId, 'phases.phase': phase },
    {
      $set: {
        'phases.$.mentorApprovalStatus': action,
        'phases.$.mentorRemarks': remarks || '',
        'phases.$.mentorReviewedAt': new Date(),
      },
    },
    { new: true }
  ).lean()

  if (!project) return errorResponse('Project not found', 404)

  return successResponse({ message: `Report ${action}`, phase: project.phases.find(p => p.phase === phase) })
}
