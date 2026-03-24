'use client'

import { useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Papa from 'papaparse'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, Alert, LoadingSpinner } from '@/components/ui'

interface ImportResult {
  teamsCreated: number
  studentsCreated: number
  errors: string[]
}

const TEMPLATE_HEADERS = [
  'team_name', 'member_name', 'email', 'roll_no', 'section',
  'course_code', 'course_name', 'semester_num', 'academic_year',
  'department', 'mentor_email'
]

const SAMPLE_DATA = [
  ['WebForge', 'Ravi Kumar', 'ravi@uni.edu', '2200156', 'A', 'FS', 'Full Stack Development', '6', '2026', 'CSE', 'priya@uni.edu'],
  ['WebForge', 'Sneha Patel', 'sneha@uni.edu', '2200157', 'A', 'FS', 'Full Stack Development', '6', '2026', 'CSE', 'priya@uni.edu'],
  ['WebForge', 'Aditya Singh', 'aditya@uni.edu', '2200158', 'A', 'FS', 'Full Stack Development', '6', '2026', 'CSE', 'priya@uni.edu'],
]

export default function AdminImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<Record<string, string>[]>([])
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setResult(null)

    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setPreview((res.data as Record<string, string>[]).slice(0, 5))
      },
    })
  }

  const handleImport = async () => {
    if (!file) return toast.error('Please select a CSV file first')
    setImporting(true)
    try {
      const parsed = await new Promise<Record<string, string>[]>((resolve) => {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (res) => resolve(res.data as Record<string, string>[]),
        })
      })

      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: parsed }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      setResult(d.data)
      toast.success(`Import complete! ${d.data.teamsCreated} teams created.`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    const csv = [TEMPLATE_HEADERS.join(','), ...SAMPLE_DATA.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'vivastream_teams_template.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Template downloaded!')
  }

  return (
    <>
      <Topbar title="Import Team Data from CSV" badge={{ label: 'Admin', color: 'violet' }} />
      <div className="p-7">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <Card className="mb-5">
              <SectionHeader title="Upload CSV File" />
              <Alert type="info">
                Upload a CSV file from Google Forms export or your records. Each row = one team member.
                All rows with the same <strong>team_name + course_code + academic_year</strong> form one team.
              </Alert>

              <div className="mt-4 mb-4">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-2">Required CSV Columns</p>
                <div className="p-3 rounded-lg font-mono text-xs text-slate-400 overflow-x-auto" style={{ background: '#020b18', border: '1px solid rgba(59,130,246,0.15)' }}>
                  {TEMPLATE_HEADERS.join(', ')}
                </div>
              </div>

              {/* Upload Zone */}
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all hover:border-blue-500 hover:bg-blue-950/10"
                style={{ borderColor: file ? '#3b82f6' : 'rgba(59,130,246,0.3)' }}
              >
                <div className="text-4xl mb-3">{file ? '✅' : '📤'}</div>
                {file ? (
                  <>
                    <p className="text-white font-medium">{file.name}</p>
                    <p className="text-slate-400 text-sm mt-1">{(file.size / 1024).toFixed(1)} KB · {preview.length} rows previewed</p>
                  </>
                ) : (
                  <>
                    <p className="text-slate-300 font-medium">Click to upload CSV file</p>
                    <p className="text-slate-500 text-sm mt-1">or drag and drop · .csv files only</p>
                  </>
                )}
                <input ref={fileRef} type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
              </div>

              <div className="flex gap-3 mt-4">
                <Button variant="outline" onClick={downloadTemplate}>⬇ Download Template</Button>
                <Button loading={importing} disabled={!file} onClick={handleImport} className="flex-1 justify-center">
                  {importing ? 'Importing...' : 'Process Import'}
                </Button>
              </div>
            </Card>

            {result && (
              <Card>
                <SectionHeader title="Import Result" />
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <div className="font-syne text-2xl font-bold text-emerald-400">{result.teamsCreated}</div>
                    <div className="text-xs text-emerald-600 mt-1">Teams Created</div>
                  </div>
                  <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
                    <div className="font-syne text-2xl font-bold text-blue-400">{result.studentsCreated}</div>
                    <div className="text-xs text-blue-600 mt-1">Students Created</div>
                  </div>
                </div>
                {result.errors.length > 0 && (
                  <div>
                    <p className="text-xs text-amber-400 font-semibold mb-2 uppercase tracking-wider">⚠️ Warnings ({result.errors.length})</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {result.errors.map((e, i) => (
                        <p key={i} className="text-xs text-amber-300 p-2 rounded" style={{ background: 'rgba(245,158,11,0.08)' }}>{e}</p>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>

          <div>
            <Card>
              <SectionHeader title="CSV Preview" />
              {preview.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(59,130,246,0.1)' }}>
                        {Object.keys(preview[0]).slice(0, 6).map(k => (
                          <th key={k} className="text-left py-2 px-2 text-slate-500 uppercase tracking-wider font-semibold">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(59,130,246,0.06)' }}>
                          {Object.values(row).slice(0, 6).map((v, j) => (
                            <td key={j} className="py-2 px-2 text-slate-300">{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-xs text-slate-600 mt-2">Showing first 5 rows · {preview.length} total</p>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-600">
                  <div className="text-4xl mb-2 opacity-40">📋</div>
                  <p>Upload a CSV file to see preview</p>
                </div>
              )}
            </Card>

            <Card className="mt-5">
              <SectionHeader title="Import Notes" />
              <ul className="space-y-2.5 text-sm text-slate-400">
                {[
                  'Each row represents one team member',
                  'Rows with the same team_name + course_code + academic_year are grouped into one team',
                  'Teams must have 3 or 4 members',
                  'The mentor_email must match an existing faculty account',
                  'If a student email already exists, the existing account is reused',
                  'Student default password = their roll_no (they should change it)',
                  'Course is created automatically if it does not exist',
                  'Team IDs are auto-generated (e.g. FS-VI-T101-2026)',
                ].map((note, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-500 mt-0.5">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
