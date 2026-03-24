import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Team from '@/models/Team'
import Project from '@/models/Project'
import Evaluation from '@/models/Evaluation'
import VivaSlot from '@/models/VivaSlot'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['student'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()

  const team = await Team.findOne({
    members: new mongoose.Types.ObjectId(auth.user.userId),
    isActive: true,
  })
    .populate('courseId', 'code name semester academicYear')
    .populate('members', 'name email rollNo section')
    .populate('mentorId', 'name email employeeId')
    .lean()

  if (!team) return successResponse(null)

  const project = await Project.findOne({ teamId: team._id }).lean()

  // Get current phase evaluation & slot
  const evaluation = await Evaluation.findOne({
    teamId: team._id,
    phase: team.currentPhase,
  })
    .populate('evaluatorId', 'name email')
    .lean()

  const bookedSlot = await VivaSlot.findOne({
    bookedByTeamId: team._id,
    phase: team.currentPhase,
    status: { $in: ['booked', 'completed'] },
  }).lean()

  return successResponse({ team, project, evaluation, bookedSlot })
}
