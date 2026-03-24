import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/db'
import User from '@/models/User'

export async function POST(request: NextRequest) {
  try {
    await connectDB()
    const body = await request.json()
    const { name, email, password, role, rollNo, section, department, employeeId } = body

    if (!name || !email || !password || !role) {
      return NextResponse.json({ success: false, error: 'All required fields must be filled' }, { status: 400 })
    }

    const existing = await User.findOne({ email: email.toLowerCase() })
    if (existing) {
      return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 409 })
    }

    const user = await User.create({
      name, email: email.toLowerCase(), password, role,
      ...(role === 'student' ? { rollNo, section, department: department || 'CSE' } : {}),
      ...(role === 'faculty' ? { employeeId, department: department || 'CSE' } : {}),
    })

    return NextResponse.json({
      success: true,
      data: { _id: user._id, name: user.name, email: user.email, role: user.role },
    }, { status: 201 })
  } catch (error: unknown) {
    console.error('Signup error:', error)
    if (error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === '11000') {
      return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 409 })
    }
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
