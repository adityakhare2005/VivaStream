import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import User from '@/models/User'
import Team from '@/models/Team'
import Course from '@/models/Course'
import Project from '@/models/Project'
import { requireAuth } from '@/lib/auth-helper'
import { generateTeamId } from '@/lib/team-id'

/**
 * Expected CSV columns:
 * member_name, email, roll_no, section, course_code, semester_num, academic_year, team_name, mentor_email
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['admin'])
  if ('error' in auth) return NextResponse.json({ success: false, error: auth.error }, { status: auth.status })

  await connectDB()

  const body = await request.json()
  const { rows } = body // array of parsed CSV rows

  if (!rows?.length) {
    return NextResponse.json({ success: false, error: 'No data provided' }, { status: 400 })
  }

  const results = { teamsCreated: 0, studentsCreated: 0, errors: [] as string[] }

  // Group by team_name + course_code + academic_year
  const teamGroups = new Map<string, typeof rows>()
  for (const row of rows) {
    const key = `${row.team_name}__${row.course_code}__${row.academic_year}`
    if (!teamGroups.has(key)) teamGroups.set(key, [])
    teamGroups.get(key)!.push(row)
  }

  for (const [, members] of teamGroups) {
    const first = members[0]
    try {
      // Find or create course
      let course = await Course.findOne({
        code: first.course_code.toUpperCase(),
        academicYear: first.academic_year,
      })

      if (!course) {
        const semNum = Number(first.semester_num) || 6
        course = await Course.create({
          code: first.course_code.toUpperCase(),
          name: first.course_name || first.course_code,
          semesterNum: semNum,
          semester: toRoman(semNum),
          academicYear: first.academic_year,
          department: first.department || 'CSE',
        })
      }

      // Find mentor
      const mentor = await User.findOne({ email: first.mentor_email?.toLowerCase(), role: 'faculty' })
      if (!mentor) {
        results.errors.push(`Team ${first.team_name}: Mentor ${first.mentor_email} not found`)
        continue
      }

      // Create/find students
      const studentIds = []
      for (const m of members) {
        let student = await User.findOne({ email: m.email.toLowerCase() })
        if (!student) {
          student = await User.create({
            name: m.member_name,
            email: m.email.toLowerCase(),
            password: m.roll_no || 'password123',
            role: 'student',
            rollNo: m.roll_no,
            section: m.section?.toUpperCase(),
            department: course.department,
          })
          results.studentsCreated++
        }
        studentIds.push(student._id)
      }

      // Generate team ID
      const teamCount = await Team.countDocuments({ courseId: course._id })
      const teamNumber = teamCount + 101
      const teamId = generateTeamId(course.code, course.semester, teamNumber, course.academicYear)

      // Create team
      const team = await Team.create({
        teamId,
        name: first.team_name,
        courseId: course._id,
        section: first.section?.toUpperCase() || 'A',
        members: studentIds,
        mentorId: mentor._id,
        currentPhase: 1,
      })

      // Create project
      await Project.create({
        teamId: team._id,
        title: `${first.team_name} Project`,
        description: '',
      })

      results.teamsCreated++
    } catch (err) {
      results.errors.push(`Team ${first.team_name}: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  return NextResponse.json({ success: true, data: results })
}

function toRoman(n: number) {
  const map: [number, string][] = [[8,'VIII'],[7,'VII'],[6,'VI'],[5,'V'],[4,'IV'],[3,'III'],[2,'II'],[1,'I']]
  for (const [v, r] of map) if (n >= v) return r
  return String(n)
}
