import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import User from '@/models/User'
import Team from '@/models/Team'
import Course from '@/models/Course'
import Evaluation from '@/models/Evaluation'
import VivaSlot from '@/models/VivaSlot'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()

  const [
    totalStudents, totalFaculty, totalTeams, totalCourses,
    completedEvals, pendingEvals, scheduledEvals, totalSlots,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'faculty' }),
    Team.countDocuments({ isActive: true }),
    Course.countDocuments({ isActive: true }),
    Evaluation.countDocuments({ status: 'completed' }),
    Evaluation.countDocuments({ status: 'pending' }),
    Evaluation.countDocuments({ status: 'scheduled' }),
    VivaSlot.countDocuments(),
  ])

  // Per-course phase progress
  const courses = await Course.find({ isActive: true }).lean()
  const courseProgress = await Promise.all(
    courses.map(async (c) => {
      const teams = await Team.find({ courseId: c._id, isActive: true }).lean()
      const phase1done = teams.filter(t => t.currentPhase > 1).length
      const phase2done = teams.filter(t => t.currentPhase > 2).length
      const phase3done = teams.filter(t => t.currentPhase > 3).length
      return {
        courseId: c._id,
        courseCode: c.code,
        courseName: c.name,
        semester: c.semester,
        totalTeams: teams.length,
        phase1: { done: phase1done, pct: teams.length ? Math.round(phase1done / teams.length * 100) : 0 },
        phase2: { done: phase2done, pct: teams.length ? Math.round(phase2done / teams.length * 100) : 0 },
        phase3: { done: phase3done, pct: teams.length ? Math.round(phase3done / teams.length * 100) : 0 },
      }
    })
  )

  return successResponse({
    totals: { totalStudents, totalFaculty, totalTeams, totalCourses },
    evaluations: { completed: completedEvals, pending: pendingEvals, scheduled: scheduledEvals },
    slots: { total: totalSlots },
    courseProgress,
  })
}
