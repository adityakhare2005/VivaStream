import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Evaluation from '@/models/Evaluation'
import Team from '@/models/Team'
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

  const evaluations = await Evaluation.find({
    teamId: team._id,
    status: 'completed',
  })
    .populate('evaluatorId', 'name')
    .populate('grades.studentId', 'name rollNo')
    .sort({ phase: 1 })
    .lean()

  // Extract this student's grades from each evaluation
  const myGrades = evaluations.map((ev) => {
    const myGrade = ev.grades.find(
      (g) => g.studentId._id?.toString() === auth.user.userId ||
             g.studentId.toString() === auth.user.userId
    )
    return {
      phase: ev.phase,
      evaluator: ev.evaluatorId,
      grade: myGrade || null,
      teamGrades: ev.grades, // for team overview
      completedAt: ev.completedAt,
    }
  })

  return successResponse(myGrades)
}
