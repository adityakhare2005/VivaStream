import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Evaluation from '@/models/Evaluation'
import Team from '@/models/Team'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

// POST: Submit grades for all students in a team
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { evaluationId, grades } = await request.json()
  // grades: [{ studentId, marks, remarks, isAbsent }]

  if (!evaluationId || !grades?.length) {
    return errorResponse('evaluationId and grades array required')
  }

  const evaluation = await Evaluation.findOne({
    _id: evaluationId,
    evaluatorId: auth.user.userId,
  })
  if (!evaluation) return errorResponse('Evaluation not found or unauthorized', 404)
  if (evaluation.status === 'completed') return errorResponse('Evaluation already completed')

  // Validate marks
  for (const g of grades) {
    if (!g.isAbsent && (g.marks < 0 || g.marks > 100)) {
      return errorResponse(`Marks must be between 0 and 100`)
    }
  }

  evaluation.grades = grades.map((g: { studentId: string; marks: number; remarks: string; isAbsent: boolean }) => ({
    studentId: g.studentId,
    marks: g.isAbsent ? 0 : g.marks,
    remarks: g.remarks || '',
    isAbsent: g.isAbsent || false,
    gradedAt: new Date(),
  }))
  evaluation.status = 'completed'
  evaluation.completedAt = new Date()
  await evaluation.save()

  // Advance team to next phase if this phase is done
  const team = await Team.findById(evaluation.teamId)
  if (team && team.currentPhase === evaluation.phase && evaluation.phase < 3) {
    team.currentPhase = evaluation.phase + 1
    await team.save()
  }

  const populated = await Evaluation.findById(evaluation._id)
    .populate('grades.studentId', 'name rollNo section')
    .populate('teamId', 'teamId name')
    .lean()

  return successResponse(populated)
}
