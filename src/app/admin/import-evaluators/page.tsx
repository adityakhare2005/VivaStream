'use client'

import { useState, useRef } from 'react'
import toast from 'react-hot-toast'
import * as XLSX from 'xlsx'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, Alert, FormField, Select, LoadingSpinner } from '@/components/ui'

interface ExcelRow {
  teamId: string
  evaluator: string
  date: string
  day: string
  time: string
  venue: string
}

interface ImportResult {
  assigned: number
  skipped: number
  facultyCreated: number
  errors: string[]
}

interface Course { _id: string; code: string; name: string; semester: string }

export default function ImportEvaluatorsPage() {
  const [rows, setRows] = useState<ExcelRow[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedPhase, setSelectedPhase] = useState('1')
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Load courses on mount
  useState(() => {
    fetch('/api/admin/courses').then(r => r.json()).then(d => {
      if (d.success) setCourses(d.data)
    })
  })

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setResult(null)

    const reader = new FileReader()
    reader.onload = (evt) => {
      const data = evt.target?.result
      const wb = XLSX.read(data, { type: 'binary', cellDates: true })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json(ws, { header: 1 }) as unknown[][]

      // Skip header row, map columns exactly as in the Excel
      const parsed: ExcelRow[] = []
      for (let i = 1; i < json.length; i++) {
        const row = json[i]
        if (!row[0]) continue // skip empty rows
        
        // Handle date — could be a Date object or string from XLSX
        let dateStr = ''
        if (row[2] instanceof Date) {
          dateStr = (row[2] as Date).toISOString().split('T')[0]
        } else if (row[2]) {
          dateStr = String(row[2])
        }

        parsed.push({
          teamId: String(row[0] || '').trim(),
          evaluator: String(row[1] || '').trim(),
          date: dateStr,
          day: String(row[3] || '').trim(),
          time: String(row[4] || '').trim(),
          venue: String(row[5] || '').trim(),
        })
      }
      setRows(parsed)
      toast.success(`Parsed ${parsed.length} rows from Excel`)
    }
    reader.readAsBinaryString(f)
  }

  const handleImport = async () => {
    if (!rows.length) return toast.error('Upload an Excel file first')
    if (!selectedPhase) return toast.error('Select the phase this list is for')

    setImporting(true)
    try {
      const res = await fetch('/api/admin/import-evaluators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows,
          phase: Number(selectedPhase),
          courseId: selectedCourse || undefined,
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      setResult(d.data)
      toast.success(`✅ ${d.data.assigned} teams assigned!`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  // Group preview by evaluator
  const byEvaluator = rows.reduce((acc, r) => {
    if (!acc[r.evaluator]) acc[r.evaluator] = { teams: [], venue: r.venue, time: r.time, date: r.date }
    acc[r.evaluator].teams.push(r.teamId)
    return acc
  }, {} as Record<string, { teams: string[]; venue: string; time: string; date: string }>)

  return (
    <>
      <Topbar title="Import Evaluator Assignments" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <Alert type="info">
          Upload the Excel list circulated to students — columns: <strong>Team ID, Evaluator, Date, Day, Time, Venue</strong>.
          The system will automatically assign evaluators to all teams and create faculty accounts if needed.
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
          {/* Left — Upload */}
          <div>
            <Card className="mb-5">
              <SectionHeader title="Upload Excel File" />

              {/* Upload zone */}
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all hover:border-blue-500"
                style={{ borderColor: file ? '#3b82f6' : 'rgba(59,130,246,0.3)', background: file ? 'rgba(59,130,246,0.04)' : 'transparent' }}
              >
                {file ? (
                  <div>
                    <div className="text-3xl mb-2">📊</div>
                    <p className="text-white font-semibold">{file.name}</p>
                    <p className="text-slate-400 text-sm mt-1">{rows.length} teams parsed</p>
                  </div>
                ) : (
                  <div>
                    <div className="text-3xl mb-2 opacity-40">📊</div>
                    <p className="text-slate-300 font-medium">Click to upload .xlsx file</p>
                    <p className="text-slate-500 text-sm mt-1">The evaluator assignment list Excel</p>
                  </div>
                )}
                <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFile} className="hidden" />
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <FormField label="Phase this list is for">
                  <Select value={selectedPhase} onChange={e => setSelectedPhase(e.target.value)}>
                    <option value="1">Phase 1</option>
                    <option value="2">Phase 2</option>
                    <option value="3">Phase 3</option>
                  </Select>
                </FormField>
                <FormField label="Course (auto-detected if blank)">
                  <Select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}>
                    <option value="">Auto-detect from Team ID</option>
                    {courses.map(c => (
                      <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <Button
                className="w-full justify-center mt-2"
                loading={importing}
                disabled={!rows.length}
                onClick={handleImport}
              >
                📥 Import & Assign Evaluators
              </Button>
            </Card>

            {/* Result */}
            {result && (
              <Card>
                <SectionHeader title="Import Result" />
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <div className="font-syne text-2xl font-bold text-emerald-400">{result.assigned}</div>
                    <div className="text-xs text-slate-500 mt-1">Assigned</div>
                  </div>
                  <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
                    <div className="font-syne text-2xl font-bold text-blue-400">{result.facultyCreated}</div>
                    <div className="text-xs text-slate-500 mt-1">Faculty Created</div>
                  </div>
                  <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
                    <div className="font-syne text-2xl font-bold text-amber-400">{result.skipped}</div>
                    <div className="text-xs text-slate-500 mt-1">Skipped</div>
                  </div>
                </div>
                {result.facultyCreated > 0 && (
                  <Alert type="info">
                    {result.facultyCreated} new faculty account(s) created with default password <strong>faculty123</strong>. Ask them to change it after first login.
                  </Alert>
                )}
                {result.errors.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-amber-400 font-semibold uppercase tracking-wider mb-2">⚠️ Issues ({result.errors.length})</p>
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {result.errors.map((e, i) => (
                        <p key={i} className="text-xs p-2 rounded" style={{ background: 'rgba(245,158,11,0.08)', color: '#fcd34d' }}>{e}</p>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Right — Preview */}
          <Card>
            <SectionHeader title={`Preview — ${rows.length} Teams`} />
            {rows.length === 0 ? (
              <div className="text-center py-12 text-slate-600">
                <div className="text-4xl mb-2 opacity-30">📋</div>
                <p>Upload a file to see preview</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {/* Summary by evaluator */}
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                  {Object.keys(byEvaluator).length} Evaluators
                </p>
                {Object.entries(byEvaluator).map(([evaluator, info]) => (
                  <div key={evaluator} className="p-3 rounded-xl border" style={{ background: '#0d2b54', borderColor: 'rgba(59,130,246,0.15)' }}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="font-semibold text-white text-sm">{evaluator}</div>
                        <div className="text-xs text-slate-400 mt-0.5">📍 {info.venue}</div>
                        <div className="text-xs text-slate-400">🕐 {info.time}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-syne font-bold text-lg text-blue-400">{info.teams.length}</div>
                        <div className="text-xs text-slate-500">teams</div>
                      </div>
                    </div>
                    {/* First few team IDs */}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {info.teams.slice(0, 6).map(t => (
                        <span key={t} className="text-xs px-1.5 py-0.5 rounded font-mono"
                          style={{ background: 'rgba(59,130,246,0.15)', color: '#93c5fd' }}>
                          {t}
                        </span>
                      ))}
                      {info.teams.length > 6 && (
                        <span className="text-xs text-slate-500">+{info.teams.length - 6} more</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* How it works */}
        <Card className="mt-5">
          <SectionHeader title="How This Works" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            {[
              { icon: '📊', title: 'Upload the Excel', desc: 'The same list that gets circulated to students — Team ID, Evaluator, Date, Time, Venue' },
              { icon: '🔗', title: 'Auto-matches teams', desc: 'Looks up each Team ID in the database. Skips if team not found. Enforces mentor ≠ evaluator.' },
              { icon: '👤', title: 'Creates faculty if needed', desc: 'If an evaluator\'s name isn\'t in the system yet, a faculty account is auto-created with password "faculty123"' },
            ].map(item => (
              <div key={item.icon} className="flex gap-3 p-3 rounded-xl" style={{ background: '#0d2b54' }}>
                <span className="text-2xl flex-shrink-0">{item.icon}</span>
                <div>
                  <div className="font-semibold text-white mb-1">{item.title}</div>
                  <div className="text-slate-400 text-xs">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
