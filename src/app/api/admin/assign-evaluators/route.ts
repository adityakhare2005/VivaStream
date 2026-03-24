import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Team from '@/models/Team'
import User from '@/models/User'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import mongoose from 'mongoose'

// GET: list all evaluator assignments for a course+phase
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  const phase = searchParams.get('phase')

  const filter: Record<string, unknown> = {}
  if (courseId) filter.courseId = new mongoose.Types.ObjectId(courseId)
  if (phase) filter.phase = Number(phase)

  const evaluations = await Evaluation.find(filter)
    .populate('teamId', 'teamId name mentorId members section')
    .populate('evaluatorId', 'name email')
    .lean()

  return successResponse(evaluations)
}

// POST: manually assign evaluator to a team for a phase
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { teamId, evaluatorId, phase, courseId } = await request.json()

  if (!teamId || !evaluatorId || !phase || !courseId) {
    return errorResponse('teamId, evaluatorId, phase, courseId required')
  }

  const team = await Team.findById(teamId)
  if (!team) return errorResponse('Team not found', 404)

  // CONSTRAINT: mentor cannot be evaluator for the same team
  if (team.mentorId.toString() === evaluatorId) {
    return errorResponse('A mentor cannot be the evaluator for the same team', 422)
  }

  // Upsert evaluation record
  const evaluation = await Evaluation.findOneAndUpdate(
    { teamId, phase },
    { evaluatorId, courseId, status: 'pending', grades: [] },
    { upsert: true, new: true }
  ).populate('evaluatorId', 'name email')
    .populate('teamId', 'teamId name')

  return successResponse(evaluation, 201)
}

// PUT: auto-assign all teams for a course+phase
export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { courseId, phase } = await request.json()

  if (!courseId || !phase) return errorResponse('courseId and phase required')

  const teams = await Team.find({ courseId, isActive: true }).lean()
  const faculty = await User.find({ role: 'faculty' }).lean()

  if (!faculty.length) return errorResponse('No faculty available for assignment')

  const assigned: string[] = []
  const errors: string[] = []

  // Shuffle faculty for random assignment
  const shuffled = [...faculty].sort(() => Math.random() - 0.5)

  for (let i = 0; i < teams.length; i++) {
    const team = teams[i]

    // Find eligible evaluators (not the mentor for this team)
    const eligible = shuffled.filter(f => f._id.toString() !== team.mentorId.toString())

    if (!eligible.length) {
      errors.push(`Team ${team.teamId}: No eligible evaluator (all are mentors)`)
      continue
    }

    // Round-robin from eligible list
    const evaluator = eligible[i % eligible.length]

    await Evaluation.findOneAndUpdate(
      { teamId: team._id, phase },
      {
        evaluatorId: evaluator._id,
        courseId,
        status: 'pending',
        grades: team.members.map((memberId: mongoose.Types.ObjectId) => ({
          studentId: memberId,
          marks: 0,
          remarks: '',
          isAbsent: false,
        })),
      },
      { upsert: true, new: true }
    )

    assigned.push(team.teamId)
  }

  return successResponse({
    assigned: assigned.length,
    errors,
    message: `Auto-assigned ${assigned.length} teams for Phase ${phase}`,
  })
}
