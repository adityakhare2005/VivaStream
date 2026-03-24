import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import VivaSlot from '@/models/VivaSlot'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const slots = await VivaSlot.find({ evaluatorId: auth.user.userId })
    .populate('bookedByTeamId', 'teamId name')
    .populate('courseId', 'code name')
    .sort({ date: 1, startTime: 1 })
    .lean()

  return successResponse(slots)
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { slots, courseId, phase } = await request.json()
  // slots: [{ date, startTime, durationMinutes }]

  if (!slots?.length || !courseId || !phase) {
    return errorResponse('slots array, courseId, and phase are required')
  }

  const created = await VivaSlot.insertMany(
    slots.map((s: { date: string; startTime: string; durationMinutes: number }) => ({
      evaluatorId: auth.user.userId,
      courseId,
      phase: Number(phase),
      date: s.date,
      startTime: s.startTime,
      durationMinutes: s.durationMinutes || 30,
      status: 'available',
    }))
  )

  return successResponse(created, 201)
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request, ['faculty'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const { searchParams } = new URL(request.url)
  const slotId = searchParams.get('slotId')
  if (!slotId) return errorResponse('slotId required')

  const slot = await VivaSlot.findOne({ _id: slotId, evaluatorId: auth.user.userId })
  if (!slot) return errorResponse('Slot not found', 404)
  if (slot.status === 'booked') return errorResponse('Cannot delete a booked slot')

  await VivaSlot.findByIdAndDelete(slotId)
  return successResponse({ message: 'Slot deleted' })
}
