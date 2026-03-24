'use client'

import { useEffect, useState } from 'react'
import Topbar from '@/components/shared/Topbar'
import { Card, LoadingSpinner, Badge, Alert, EmptyState } from '@/components/ui'

interface QueueData {
  booked: boolean
  slot: { date: string; startTime: string; durationMinutes: number; phase: number; evaluatorId: { name: string; email: string } } | null
  evaluation: { status: string; phase: number } | null
  queuePosition: number | null
  teamsAhead: number | null
  estimatedWaitMins: number | null
}

export default function StudentQueuePage() {
  const [data, setData] = useState<QueueData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchQueue = () => {
    fetch('/api/student/queue').then(r => r.json()).then(d => {
      if (d.success) setData(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchQueue()
    // Poll every 30s for live updates
    const interval = setInterval(fetchQueue, 30000)
    return () => clearInterval(interval)
  }, [])

  const statusColor = (s: string): Parameters<typeof Badge>[0]['color'] =>
    s === 'completed' ? 'green' : s === 'in_progress' ? 'cyan' : s === 'scheduled' ? 'blue' : 'amber'

  return (
    <>
      <Topbar title="Queue Status" badge={{ label: 'Live', color: 'green' }} />
      <div className="p-7">
        {loading ? <LoadingSpinner text="Fetching queue..." /> : !data?.booked ? (
          <div>
            <EmptyState icon="⏳" title="Not in queue" subtitle="Book a viva slot first to see your queue position." />
            <div className="text-center mt-4">
              <a href="/student/book-slot">
                <button className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors">
                  Book a Slot →
                </button>
              </a>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-5">
            {/* Live indicator */}
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live — updates every 30 seconds
            </div>

            {/* Queue Position */}
            <Card>
              <div className="text-center py-4">
                <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold mb-2">Your Queue Position</div>
                <div className="font-syne font-extrabold leading-none"
                  style={{ fontSize: '80px', background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  #{data.queuePosition}
                </div>
                <div className="text-slate-400 mt-2">
                  {data.teamsAhead === 0 ? "🎉 You're next!" : `${data.teamsAhead} team(s) ahead of you`}
                </div>
                {data.estimatedWaitMins !== null && data.estimatedWaitMins > 0 && (
                  <div className="mt-2 text-sm text-slate-400">
                    Estimated wait: <span className="font-bold text-blue-400">{data.estimatedWaitMins} minutes</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Slot Details */}
            {data.slot && (
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Slot Details</div>
                  <div className="font-syne font-bold text-white text-lg">{data.slot.date}</div>
                  <div className="font-syne font-bold text-3xl mt-1" style={{ color: '#3b82f6' }}>{data.slot.startTime}</div>
                  <div className="text-sm text-slate-400 mt-1">{data.slot.durationMinutes} min · Phase {data.slot.phase}</div>
                </Card>
                <Card>
                  <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2">Evaluator</div>
                  <div className="font-semibold text-white">{data.slot.evaluatorId?.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{data.slot.evaluatorId?.email}</div>
                  {data.evaluation && (
                    <div className="mt-3">
                      <Badge color={statusColor(data.evaluation.status)}>{data.evaluation.status.replace('_', ' ')}</Badge>
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* Checklist */}
            <Card>
              <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Viva Day Checklist</div>
              <ul className="space-y-2">
                {[
                  { item: 'Project report printed + digital copy', done: true },
                  { item: 'Presentation (PPTX) ready on laptop', done: true },
                  { item: 'All team members present', done: data.teamsAhead !== null },
                  { item: 'Demo/prototype ready to show', done: false },
                  { item: 'Student ID card', done: false },
                ].map((c, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span style={{ color: c.done ? '#10b981' : '#475569' }}>{c.done ? '✅' : '⬜'}</span>
                    <span style={{ color: c.done ? '#cbd5e1' : '#64748b' }}>{c.item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {data.evaluation?.status === 'in_progress' && (
              <Alert type="success">
                🎤 <strong>Your viva has started!</strong> Please go to the evaluator&apos;s room now.
              </Alert>
            )}
          </div>
        )}
      </div>
    </>
  )
}
