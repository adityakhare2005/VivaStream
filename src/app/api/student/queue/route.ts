import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import VivaSlot from '@/models/VivaSlot'
import Team from '@/models/Team'
import Evaluation from '@/models/Evaluation'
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
  }).lean()
  if (!team) return errorResponse('Not part of a team', 404)

  const bookedSlot = await VivaSlot.findOne({
    bookedByTeamId: team._id,
    phase: team.currentPhase,
    status: 'booked',
  })
    .populate('evaluatorId', 'name email')
    .lean()

  if (!bookedSlot) {
    return successResponse({ booked: false, slot: null, queuePosition: null, teamsAhead: null })
  }

  // Count how many teams booked the same evaluator on the same day before this slot's time
  const teamsAhead = await VivaSlot.countDocuments({
    evaluatorId: bookedSlot.evaluatorId,
    date: bookedSlot.date,
    phase: bookedSlot.phase,
    status: 'booked',
    startTime: { $lt: bookedSlot.startTime },
  })

  const evaluation = await Evaluation.findOne({
    teamId: team._id,
    phase: team.currentPhase,
  })
    .populate('evaluatorId', 'name email')
    .lean()

  return successResponse({
    booked: true,
    slot: bookedSlot,
    evaluation,
    queuePosition: teamsAhead + 1,
    teamsAhead,
    estimatedWaitMins: teamsAhead * (bookedSlot.durationMinutes || 30),
  })
}
