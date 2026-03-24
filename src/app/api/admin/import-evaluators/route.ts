import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import Team from '@/models/Team'
import User from '@/models/User'
import Course from '@/models/Course'
import Evaluation from '@/models/Evaluation'
import { requireAuth } from '@/lib/auth-helper'

/**
 * Import evaluator assignments from Excel-exported JSON.
 *
 * Excel format (exactly as provided):
 *   Column A: Team ID     e.g. "FS-VI-T001"
 *   Column B: Evaluator   e.g. "Mr. Kuldeep Nautiyal"
 *   Column C: Date        e.g. "2026-02-19"
 *   Column D: Day         e.g. "Thursday"
 *   Column E: Time        e.g. "2:00 PM - 05:00 PM"
 *   Column F: Venue       e.g. "LT-8"
 *
 * The frontend parses the Excel with SheetJS and sends rows as JSON.
 *
 * POST body: { rows: [ { teamId, evaluator, date, day, time, venue } ], phase, courseId }
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return NextResponse.json({ success: false, error: auth.error }, { status: auth.status })

  await connectDB()

  const body = await request.json()
  const { rows, phase, courseId } = body

  if (!rows?.length) return NextResponse.json({ success: false, error: 'No rows provided' }, { status: 400 })
  if (!phase) return NextResponse.json({ success: false, error: 'phase is required' }, { status: 400 })

  const results = {
    assigned: 0,
    skipped: 0,
    facultyCreated: 0,
    errors: [] as string[],
  }

  for (const row of rows) {
    const { teamId, evaluator, date, time, venue } = row

    if (!teamId || !evaluator) {
      results.errors.push(`Row missing teamId or evaluator: ${JSON.stringify(row)}`)
      results.skipped++
      continue
    }

    try {
      // Find the team by teamId string (e.g. "FS-VI-T001")
      const team = await Team.findOne({ teamId: teamId.trim().toUpperCase() })
      if (!team) {
        results.errors.push(`Team not found: ${teamId}`)
        results.skipped++
        continue
      }

      // Resolve courseId — use team's courseId if not provided
      const resolvedCourseId = courseId || team.courseId

      // Find or auto-create faculty by name
      let faculty = await User.findOne({
        name: { $regex: new RegExp(`^${evaluator.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        role: 'faculty',
      })

      if (!faculty) {
        // Auto-create faculty account (admin can set password later)
        const emailSlug = evaluator.trim().toLowerCase()
          .replace(/^(dr\.|mr\.|ms\.|prof\.)\s*/i, '')
          .replace(/\s+/g, '.')
          .replace(/[^a-z.]/g, '')
        const email = `${emailSlug}@faculty.vivastream.edu`
        const existingByEmail = await User.findOne({ email })
        if (existingByEmail) {
          faculty = existingByEmail
        } else {
          faculty = await User.create({
            name: evaluator.trim(),
            email,
            password: 'faculty123', // default password
            role: 'faculty',
            department: 'CSE',
          })
          results.facultyCreated++
        }
      }

      // Enforce mentor ≠ evaluator constraint
      if (team.mentorId && team.mentorId.toString() === faculty._id.toString()) {
        results.errors.push(`${teamId}: Mentor cannot be evaluator — skipped`)
        results.skipped++
        continue
      }

      // Parse date to string format
      let dateStr = ''
      if (date) {
        if (date instanceof Date || (typeof date === 'string' && date.includes('T'))) {
          dateStr = new Date(date).toISOString().split('T')[0]
        } else {
          dateStr = String(date).split('T')[0]
        }
      }

      // Upsert evaluation record
      await Evaluation.findOneAndUpdate(
        { teamId: team._id, phase: Number(phase) },
        {
          evaluatorId: faculty._id,
          courseId: resolvedCourseId,
          status: dateStr ? 'scheduled' : 'pending',
          scheduledDate: dateStr || undefined,
          scheduledTimeSlot: time?.trim() || undefined,
          venue: venue?.trim() || undefined,
          // Pre-populate grades array with team members
          grades: team.members.map((memberId: unknown) => ({
            studentId: memberId,
            marks: 0,
            remarks: '',
            isAbsent: false,
          })),
        },
        { upsert: true, new: true }
      )

      results.assigned++
    } catch (err) {
      results.errors.push(`${teamId}: ${err instanceof Error ? err.message : 'Unknown error'}`)
      results.skipped++
    }
  }

  return NextResponse.json({ success: true, data: results })
}
