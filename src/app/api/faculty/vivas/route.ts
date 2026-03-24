import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { user } = auth

  const evaluations = await Evaluation.find({ evaluatorId: user.userId })
    .populate({
      path: 'teamId',
      select: 'teamId name section currentPhase members mentorId',
      populate: [
        { path: 'members', select: 'name rollNo section email' },
        { path: 'courseId', select: 'code name semester' },
      ],
    })
    .populate('grades.studentId', 'name rollNo section')
    .sort({ phase: 1, createdAt: 1 })
    .lean()

  // Also fetch previous phase remarks for each team
  const enriched = await Promise.all(
    evaluations.map(async (ev) => {
      let prevPhaseGrades = null
      if (ev.phase > 1) {
        const prev = await Evaluation.findOne({
          teamId: (ev.teamId as { _id: unknown })._id,
          phase: ev.phase - 1,
          status: 'completed',
        })
          .populate('grades.studentId', 'name rollNo')
          .lean()
        prevPhaseGrades = prev?.grades || null
      }
      return { ...ev, prevPhaseGrades }
    })
  )

  return successResponse(enriched)
}

// PATCH: update viva status (start / complete)
export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { evaluationId, status } = await request.json()
  if (!evaluationId || !status) return errorResponse('evaluationId and status required')

  const ev = await Evaluation.findOneAndUpdate(
    { _id: evaluationId, evaluatorId: auth.user.userId },
    {
      status,
      ...(status === 'completed' ? { completedAt: new Date() } : {}),
    },
    { new: true }
  )
  if (!ev) return errorResponse('Evaluation not found or unauthorized', 404)

  return successResponse(ev)
}
