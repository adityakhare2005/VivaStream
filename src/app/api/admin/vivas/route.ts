import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  const phase = searchParams.get('phase')
  const status = searchParams.get('status')

  const filter: Record<string, unknown> = {}
  if (courseId) filter.courseId = new mongoose.Types.ObjectId(courseId)
  if (phase) filter.phase = Number(phase)
  if (status) filter.status = status

  const evaluations = await Evaluation.find(filter)
    .populate({ path: 'teamId', select: 'teamId name section currentPhase', populate: { path: 'courseId', select: 'code name' } })
    .populate('evaluatorId', 'name email')
    .populate('grades.studentId', 'name rollNo')
    .sort({ createdAt: -1 })
    .lean()

  return successResponse(evaluations)
}

// Reschedule a viva
export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { evaluationId, newEvaluatorId, reason } = await request.json()
  if (!evaluationId) return errorResponse('evaluationId required')

  const update: Record<string, unknown> = { status: 'rescheduled' }
  if (newEvaluatorId) update.evaluatorId = newEvaluatorId
  if (reason) update.rescheduledReason = reason

  const ev = await Evaluation.findByIdAndUpdate(evaluationId, update, { new: true })
    .populate('teamId', 'teamId name')
    .populate('evaluatorId', 'name email')
    .lean()

  return successResponse(ev)
}
