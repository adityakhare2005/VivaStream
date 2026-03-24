/**
 * VivaStream Database Seed Script
 * Run: node scripts/seed.js
 *
 * Passwords are manually hashed with bcrypt BEFORE inserting.
 * The inline UserSchema has NO pre-save hooks (intentional).
 * Passwords are verified after insert to confirm correctness.
 */

const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
require('dotenv').config({ path: '.env.local' })

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vivastream'

// Safety check — make sure env loaded correctly
console.log('📡 Connecting to:', MONGODB_URI.includes('localhost') ? 'LOCAL MongoDB' : 'MongoDB Atlas ✅')

// ── Inline schemas for seeding ─────────────────────────────
// NOTE: No pre-save hooks here — we hash manually before inserting
const UserSchema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String, role: String, rollNo: String, section: String, department: String, employeeId: String, designation: String }, { timestamps: true })
const CourseSchema = new mongoose.Schema({ code: String, name: String, semester: String, semesterNum: Number, academicYear: String, department: String, isActive: { type: Boolean, default: true } }, { timestamps: true })
const TeamSchema = new mongoose.Schema({ teamId: { type: String, unique: true }, name: String, courseId: mongoose.Types.ObjectId, section: String, members: [mongoose.Types.ObjectId], mentorId: mongoose.Types.ObjectId, currentPhase: { type: Number, default: 1 }, isActive: { type: Boolean, default: true } }, { timestamps: true })
const ProjectSchema = new mongoose.Schema({
  teamId: { type: mongoose.Types.ObjectId, unique: true },
  title: String, description: String,
  phases: [{
    phase: Number, files: [],
    mentorApprovalStatus: { type: String, default: 'not_submitted' },
    mentorRemarks: String, mentorReviewedAt: Date, submittedAt: Date
  }],
  status: { type: String, default: 'ongoing' }
}, { timestamps: true })
const EvaluationSchema = new mongoose.Schema({ teamId: mongoose.Types.ObjectId, courseId: mongoose.Types.ObjectId, evaluatorId: mongoose.Types.ObjectId, phase: Number, status: { type: String, default: 'pending' }, grades: [], scheduledDate: Date, completedAt: Date }, { timestamps: true })
const VivaSlotSchema = new mongoose.Schema({ evaluatorId: mongoose.Types.ObjectId, courseId: mongoose.Types.ObjectId, phase: Number, date: String, startTime: String, durationMinutes: { type: Number, default: 30 }, status: { type: String, default: 'available' }, bookedByTeamId: mongoose.Types.ObjectId, bookedAt: Date }, { timestamps: true })

const User = mongoose.models.User || mongoose.model('User', UserSchema)
const Course = mongoose.models.Course || mongoose.model('Course', CourseSchema)
const Team = mongoose.models.Team || mongoose.model('Team', TeamSchema)
const Project = mongoose.models.Project || mongoose.model('Project', ProjectSchema)
const Evaluation = mongoose.models.Evaluation || mongoose.model('Evaluation', EvaluationSchema)
const VivaSlot = mongoose.models.VivaSlot || mongoose.model('VivaSlot', VivaSlotSchema)

async function seed() {
  await mongoose.connect(MONGODB_URI)
  console.log('✅ Connected to MongoDB:', MONGODB_URI)

  // Clear existing data
  await Promise.all([User.deleteMany({}), Course.deleteMany({}), Team.deleteMany({}), Project.deleteMany({}), Evaluation.deleteMany({}), VivaSlot.deleteMany({})])
  console.log('🗑️  Cleared existing data')

  const hash = async (pw) => bcrypt.hash(pw, 12)

  // Pre-hash all passwords BEFORE inserting
  const adminHash = await hash('admin123')
  const facultyHash = await hash('faculty123')
  const studentHash = await hash('student123')

  // Verify hashes work correctly before inserting
  const adminOk = await bcrypt.compare('admin123', adminHash)
  const facultyOk = await bcrypt.compare('faculty123', facultyHash)
  const studentOk = await bcrypt.compare('student123', studentHash)
  if (!adminOk || !facultyOk || !studentOk) {
    throw new Error('❌ Bcrypt hash verification failed! Check bcryptjs installation.')
  }
  console.log('🔑 Password hashes verified successfully')

  // ── Users ─────────────────────────────────────────────────
  const admin = await User.create({ name: 'Admin User', email: 'admin@vivastream.edu', password: adminHash, role: 'admin', department: 'CSE' })

  const faculty = await User.insertMany([
    { name: 'Dr. Priya Sharma', email: 'priya@vivastream.edu', password: facultyHash, role: 'faculty', employeeId: 'EMP001', department: 'CSE', designation: 'Associate Professor' },
    { name: 'Prof. Arjun Mehta', email: 'arjun@vivastream.edu', password: facultyHash, role: 'faculty', employeeId: 'EMP002', department: 'CSE', designation: 'Assistant Professor' },
    { name: 'Dr. Neha Kapoor', email: 'neha@vivastream.edu', password: facultyHash, role: 'faculty', employeeId: 'EMP003', department: 'CSE', designation: 'Professor' },
  ])
  console.log('👨‍🏫 Created 3 faculty + 1 admin')

  // Demo faculty (the one that logs in via demo)
  const demoFaculty = await User.create({ name: 'Prof. Demo Faculty', email: 'faculty@vivastream.edu', password: facultyHash, role: 'faculty', employeeId: 'EMP000', department: 'CSE', designation: 'Assistant Professor' })

  const students = await User.insertMany([
    { name: 'Ravi Kumar', email: 'ravi@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200156', section: 'A', department: 'CSE' },
    { name: 'Sneha Patel', email: 'sneha@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200157', section: 'A', department: 'CSE' },
    { name: 'Aditya Singh', email: 'aditya@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200158', section: 'A', department: 'CSE' },
    { name: 'Meera Nair', email: 'meera@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200172', section: 'B', department: 'CSE' },
    { name: 'Karan Gupta', email: 'karan@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200173', section: 'B', department: 'CSE' },
    { name: 'Tanvi Joshi', email: 'tanvi@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200174', section: 'B', department: 'CSE' },
    { name: 'Demo Student', email: 'student@vivastream.edu', password: studentHash, role: 'student', rollNo: '2200001', section: 'A', department: 'CSE' },
  ])
  console.log(`🎓 Created ${students.length} students`)

  // ── Courses ───────────────────────────────────────────────
  const courses = await Course.insertMany([
    { code: 'FS', name: 'Full Stack Development', semester: 'VI', semesterNum: 6, academicYear: '2026', department: 'CSE' },
    { code: 'CD', name: 'Compiler Design', semester: 'VI', semesterNum: 6, academicYear: '2026', department: 'CSE' },
    { code: 'AI', name: 'Artificial Intelligence', semester: 'V', semesterNum: 5, academicYear: '2026', department: 'CSE' },
  ])
  console.log('📚 Created 3 courses')

  const fsCourse = courses[0]
  const cdCourse = courses[1]

  // ── Teams ─────────────────────────────────────────────────
  const team1 = await Team.create({
    teamId: 'FS-VI-T156-2026', name: 'WebForge',
    courseId: fsCourse._id, section: 'A',
    members: [students[0]._id, students[1]._id, students[2]._id],
    mentorId: faculty[0]._id, // Dr. Priya is mentor
    currentPhase: 2,
  })

  const team2 = await Team.create({
    teamId: 'FS-VI-T172-2026', name: 'DataFlow',
    courseId: fsCourse._id, section: 'B',
    members: [students[3]._id, students[4]._id, students[5]._id],
    mentorId: faculty[1]._id, // Prof. Arjun is mentor
    currentPhase: 1,
  })

  // Demo student's team — mentored by demo faculty
  const demoTeam = await Team.create({
    teamId: 'FS-VI-T001-2026', name: 'DemoTeam',
    courseId: fsCourse._id, section: 'A',
    members: [students[6]._id],
    mentorId: demoFaculty._id,
    currentPhase: 2,
  })

  const cdTeam = await Team.create({
    teamId: 'CD-VI-T190-2026', name: 'ParseMasters',
    courseId: cdCourse._id, section: 'C',
    members: [students[0]._id, students[1]._id, students[2]._id],
    mentorId: faculty[2]._id,
    currentPhase: 1,
  })
  console.log('👥 Created 4 teams')

  // ── Projects ──────────────────────────────────────────────
  const defaultPhases = [
    { phase: 1, files: [], mentorApprovalStatus: 'not_submitted' },
    { phase: 2, files: [], mentorApprovalStatus: 'not_submitted' },
    { phase: 3, files: [], mentorApprovalStatus: 'not_submitted' },
  ]

  await Project.insertMany([
    {
      teamId: team1._id, title: 'Real-time Collaboration Platform',
      description: 'A full-stack platform for real-time team collaboration with WebSocket support.',
      phases: [
        { phase: 1, files: [{ name: 'Phase1_Report.pdf', url: '#', type: 'pdf', uploadedAt: new Date('2026-02-10'), uploadedBy: students[0]._id }], mentorApprovalStatus: 'approved', mentorRemarks: 'Well documented. Good work.' },
        { phase: 2, files: [], mentorApprovalStatus: 'not_submitted' },
        { phase: 3, files: [], mentorApprovalStatus: 'not_submitted' },
      ],
    },
    { teamId: team2._id, title: 'Smart Traffic Management', description: 'AI-based traffic signal optimization using computer vision.', phases: defaultPhases },
    { teamId: demoTeam._id, title: 'VivaStream Demo Project', description: 'Demo project for testing the system.', phases: [
      { phase: 1, files: [], mentorApprovalStatus: 'approved' },
      { phase: 2, files: [], mentorApprovalStatus: 'pending' },
      { phase: 3, files: [], mentorApprovalStatus: 'not_submitted' },
    ]},
    { teamId: cdTeam._id, title: 'Lexical Analyzer Generator', description: 'A tool that generates lexical analyzers from regular expressions.', phases: defaultPhases },
  ])
  console.log('📁 Created projects')

  // ── Evaluations ───────────────────────────────────────────
  // Phase 1 completed for team1 — evaluator is Prof. Arjun (not Dr. Priya who is mentor)
  await Evaluation.create({
    teamId: team1._id, courseId: fsCourse._id,
    evaluatorId: faculty[1]._id, // Arjun — not the mentor (Priya)
    phase: 1, status: 'completed', completedAt: new Date('2026-02-20'),
    grades: [
      { studentId: students[0]._id, marks: 82, remarks: 'Good understanding, needs to improve on deployment section.', isAbsent: false, gradedAt: new Date('2026-02-20') },
      { studentId: students[1]._id, marks: 79, remarks: 'Clear explanation, code quality is good.', isAbsent: false, gradedAt: new Date('2026-02-20') },
      { studentId: students[2]._id, marks: 88, remarks: 'Excellent technical knowledge and presentation.', isAbsent: false, gradedAt: new Date('2026-02-20') },
    ],
  })

  // Phase 2 scheduled for team1 — evaluator is Dr. Neha
  const ev2 = await Evaluation.create({
    teamId: team1._id, courseId: fsCourse._id,
    evaluatorId: faculty[2]._id, // Neha — not the mentor (Priya)
    phase: 2, status: 'scheduled',
    grades: students.slice(0, 3).map(s => ({ studentId: s._id, marks: 0, remarks: '', isAbsent: false })),
  })

  // Phase 1 pending for team2 — evaluator is Dr. Neha
  await Evaluation.create({
    teamId: team2._id, courseId: fsCourse._id,
    evaluatorId: faculty[2]._id,
    phase: 1, status: 'pending',
    grades: students.slice(3, 6).map(s => ({ studentId: s._id, marks: 0, remarks: '', isAbsent: false })),
  })

  // Demo student evaluation — evaluator is Dr. Neha (demo faculty is mentor, so Neha evaluates)
  await Evaluation.create({
    teamId: demoTeam._id, courseId: fsCourse._id,
    evaluatorId: faculty[2]._id,
    phase: 2, status: 'scheduled',
    grades: [{ studentId: students[6]._id, marks: 0, remarks: '', isAbsent: false }],
  })
  console.log('📋 Created evaluations')

  // ── Viva Slots ────────────────────────────────────────────
  // Dr. Neha's slots for Phase 2, FS course
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 2)
  const dateStr = tomorrow.toISOString().split('T')[0]

  const slot1 = await VivaSlot.create({
    evaluatorId: faculty[2]._id, courseId: fsCourse._id,
    phase: 2, date: dateStr, startTime: '10:00', durationMinutes: 30, status: 'booked',
    bookedByTeamId: team1._id, bookedAt: new Date(),
  })

  await VivaSlot.insertMany([
    { evaluatorId: faculty[2]._id, courseId: fsCourse._id, phase: 2, date: dateStr, startTime: '10:30', durationMinutes: 30, status: 'available' },
    { evaluatorId: faculty[2]._id, courseId: fsCourse._id, phase: 2, date: dateStr, startTime: '11:00', durationMinutes: 30, status: 'available' },
    { evaluatorId: faculty[2]._id, courseId: fsCourse._id, phase: 2, date: dateStr, startTime: '11:30', durationMinutes: 30, status: 'available' },
    // Demo team slot — booked
    { evaluatorId: faculty[2]._id, courseId: fsCourse._id, phase: 2, date: dateStr, startTime: '09:30', durationMinutes: 30, status: 'booked', bookedByTeamId: demoTeam._id, bookedAt: new Date() },
  ])

  // Update evaluation with scheduled date
  await Evaluation.findByIdAndUpdate(ev2._id, { scheduledDate: dateStr })
  console.log('🕐 Created viva slots')

  console.log('\n✅ Seed complete!\n')
  console.log('─────────────────────────────────────────────')
  console.log('Demo Login Credentials:')
  console.log('  Admin:   admin@vivastream.edu    / admin123')
  console.log('  Faculty: faculty@vivastream.edu  / faculty123')
  console.log('  Student: student@vivastream.edu  / student123')
  console.log('─────────────────────────────────────────────')
  console.log('\nOther test accounts (password: same as role):')
  console.log('  Faculty: priya@vivastream.edu  (mentors WebForge)')
  console.log('  Faculty: neha@vivastream.edu   (evaluates most teams)')
  console.log('  Student: ravi@vivastream.edu   (Team: FS-VI-T156-2026)')

  await mongoose.disconnect()
  process.exit(0)
}

seed().catch(err => {
  console.error('❌ Seed failed:', err)
  process.exit(1)
})
