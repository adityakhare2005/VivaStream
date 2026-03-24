'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, LoadingSpinner, Badge, Alert, EmptyState } from '@/components/ui'

interface SlotData {
  slots: { _id: string; date: string; startTime: string; durationMinutes: number; status: string; evaluatorId: { name: string; email: string } }[]
  evaluatorId: string
}

export default function StudentBookSlotPage() {
  const [data, setData] = useState<SlotData | null>(null)
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState<string | null>(null)
  const [error, setError] = useState('')

  const fetchSlots = () => {
    fetch('/api/student/book-slot').then(r => r.json()).then(d => {
      if (d.success) setData(d.data)
      else setError(d.error)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchSlots() }, [])

  const handleBook = async (slotId: string) => {
    setBooking(slotId)
    try {
      const res = await fetch('/api/student/book-slot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Slot booked! 🎉')
      fetchSlots()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Booking failed') }
    finally { setBooking(null) }
  }

  // Group slots by date
  const slotsByDate = data?.slots?.reduce((acc, s) => {
    if (!acc[s.date]) acc[s.date] = []
    acc[s.date].push(s)
    return acc
  }, {} as Record<string, typeof data.slots>) || {}

  return (
    <>
      <Topbar title="Book Viva Slot" badge={{ label: 'Student', color: 'green' }} />
      <div className="p-7">
        {loading ? <LoadingSpinner /> : error ? (
          <Alert type="warning">{error}</Alert>
        ) : !data?.slots?.length ? (
          <EmptyState icon="📅" title="No slots available" subtitle="Your evaluator hasn't added availability slots yet. Check back later." />
        ) : (
          <>
            {data.slots[0]?.evaluatorId && (
              <Card className="mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-syne font-bold text-white"
                    style={{ background: 'linear-gradient(135deg,#06b6d4,#0284c7)' }}>
                    {data.slots[0].evaluatorId.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Your Assigned Evaluator</div>
                    <div className="font-semibold text-white mt-0.5">{data.slots[0].evaluatorId.name}</div>
                    <div className="text-xs text-slate-400">{data.slots[0].evaluatorId.email}</div>
                  </div>
                </div>
              </Card>
            )}

            <Alert type="info">
              Slots are first-come-first-served. Once you book a slot, it cannot be cancelled without admin help.
            </Alert>

            <div className="mt-5 space-y-6">
              {Object.entries(slotsByDate).map(([date, daySlots]) => (
                <div key={date}>
                  <h3 className="font-syne font-bold text-slate-300 text-sm mb-3 flex items-center gap-2">
                    <span>📅</span> {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {daySlots.map(slot => (
                      <div key={slot._id}
                        className="p-4 rounded-xl border transition-all"
                        style={{ background: '#0a1f3d', borderColor: 'rgba(16,185,129,0.25)' }}>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="font-syne font-bold text-2xl text-blue-400">{slot.startTime}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{slot.durationMinutes} min slot</div>
                          </div>
                          <Badge color="green">Available</Badge>
                        </div>
                        <Button
                          className="w-full justify-center"
                          loading={booking === slot._id}
                          onClick={() => handleBook(slot._id)}
                        >
                          Book This Slot
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}
