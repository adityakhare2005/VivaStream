import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import VivaSlot from '@/models/VivaSlot'
import Team from '@/models/Team'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import mongoose from 'mongoose'

// GET: available slots for the student's assigned evaluator
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['student'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()

  const team = await Team.findOne({
    members: new mongoose.Types.ObjectId(auth.user.userId),
    isActive: true,
  }).lean()

  if (!team) return errorResponse('You are not part of a team', 404)

  const evaluation = await Evaluation.findOne({
    teamId: team._id,
    phase: team.currentPhase,
  }).lean()

  if (!evaluation) return errorResponse('No evaluator assigned yet', 404)

  const slots = await VivaSlot.find({
    evaluatorId: evaluation.evaluatorId,
    courseId: team.courseId,
    phase: team.currentPhase,
    status: 'available',
    date: { $gte: new Date().toISOString().split('T')[0] },
  })
    .populate('evaluatorId', 'name email')
    .sort({ date: 1, startTime: 1 })
    .lean()

  return successResponse({ slots, evaluatorId: evaluation.evaluatorId })
}

// POST: Book a slot — ATOMIC to prevent race conditions
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['student'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { slotId } = await request.json()
  if (!slotId) return errorResponse('slotId required')

  const team = await Team.findOne({
    members: new mongoose.Types.ObjectId(auth.user.userId),
    isActive: true,
  }).lean()
  if (!team) return errorResponse('You are not part of a team', 404)

  // Check if team already has a slot for this phase
  const existingBooking = await VivaSlot.findOne({
    bookedByTeamId: team._id,
    phase: team.currentPhase,
    status: { $in: ['booked', 'completed'] },
  }).lean()
  if (existingBooking) return errorResponse('Your team already has a slot booked for this phase')

  // ATOMIC: findOneAndUpdate with status: 'available' condition prevents double-booking
  const slot = await VivaSlot.findOneAndUpdate(
    { _id: slotId, status: 'available' },  // only update if still available
    {
      status: 'booked',
      bookedByTeamId: team._id,
      bookedAt: new Date(),
    },
    { new: true }
  )
    .populate('evaluatorId', 'name email')
    .lean()

  if (!slot) {
    return errorResponse('Slot is no longer available. Please choose another slot.', 409)
  }

  // Update evaluation status to scheduled
  await Evaluation.findOneAndUpdate(
    { teamId: team._id, phase: team.currentPhase },
    { status: 'scheduled', scheduledDate: slot.date }
  )

  return successResponse(slot, 201)
}
