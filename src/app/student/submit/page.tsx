'use client'

import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Topbar from '@/components/shared/Topbar'
import { Card, SectionHeader, Button, LoadingSpinner, Badge, Alert } from '@/components/ui'

interface SubmitData {
  project: { title: string; phases: { phase: number; files: { name: string; url: string; type: string; uploadedAt: string }[]; mentorApprovalStatus: string; mentorRemarks: string }[] }
  currentPhase: number
}

export default function StudentSubmitPage() {
  const [data, setData] = useState<SubmitData | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchData = () => {
    fetch('/api/student/submit-files').then(r => r.json()).then(d => {
      if (d.success) setData(d.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setSelectedFiles(Array.from(e.target.files))
  }

  const handleUpload = async () => {
    if (!selectedFiles.length) return toast.error('Select files to upload')
    setUploading(true)
    try {
      const formData = new FormData()
      selectedFiles.forEach(f => formData.append('files', f))
      const res = await fetch('/api/student/submit-files', { method: 'POST', body: formData })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Files submitted! Awaiting mentor review.')
      setSelectedFiles([])
      fetchData()
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Error') }
    finally { setUploading(false) }
  }

  if (loading) return <><Topbar title="Submit Files" badge={{ label: 'Student', color: 'green' }} /><LoadingSpinner /></>

  const phase = data?.currentPhase || 1
  const phaseData = data?.project?.phases?.find(p => p.phase === phase)
  const approvalStatus = phaseData?.mentorApprovalStatus || 'not_submitted'
  const isLocked = approvalStatus === 'approved'

  return (
    <>
      <Topbar title={`Submit Files — Phase ${phase}`} badge={{ label: 'Student', color: 'green' }} />
      <div className="p-7">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload section */}
          <div>
            <Card className="mb-5">
              <SectionHeader title={`Phase ${phase} Submission`} />

              {isLocked ? (
                <Alert type="success">
                  ✅ Your report has been <strong>approved</strong> by your mentor. You cannot resubmit after approval.
                </Alert>
              ) : approvalStatus === 'disapproved' ? (
                <Alert type="error">
                  ❌ Mentor disapproved: &quot;{phaseData?.mentorRemarks || 'Please revise and resubmit'}&quot;
                  <br /><strong className="mt-1 block">Upload new files below to resubmit.</strong>
                </Alert>
              ) : approvalStatus === 'pending' ? (
                <Alert type="warning">
                  ⏳ Files submitted and awaiting mentor review. You can resubmit to replace current files.
                </Alert>
              ) : (
                <Alert type="info">
                  Upload your project report (PDF) and presentation (PPTX) for Phase {phase}. Your mentor will review before your viva.
                </Alert>
              )}

              {!isLocked && (
                <div className="mt-4">
                  {/* Drop zone */}
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all"
                    style={{ borderColor: selectedFiles.length ? '#3b82f6' : 'rgba(59,130,246,0.3)', background: selectedFiles.length ? 'rgba(59,130,246,0.05)' : 'transparent' }}
                  >
                    {selectedFiles.length > 0 ? (
                      <div>
                        <div className="text-3xl mb-2">📁</div>
                        <p className="text-white font-medium">{selectedFiles.length} file(s) selected</p>
                        <div className="mt-2 space-y-1">
                          {selectedFiles.map((f, i) => (
                            <p key={i} className="text-xs text-slate-400">{f.name} ({(f.size / 1024).toFixed(0)} KB)</p>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-3xl mb-2 opacity-40">📤</div>
                        <p className="text-slate-300 font-medium">Click to select files</p>
                        <p className="text-slate-500 text-sm mt-1">PDF report + PPTX presentation</p>
                      </div>
                    )}
                    <input ref={fileRef} type="file" multiple accept=".pdf,.ppt,.pptx" onChange={handleFileSelect} className="hidden" />
                  </div>

                  <Button
                    className="w-full justify-center mt-4"
                    loading={uploading}
                    disabled={!selectedFiles.length}
                    onClick={handleUpload}
                  >
                    📤 Submit for Mentor Review
                  </Button>
                </div>
              )}
            </Card>

            {/* What to submit */}
            <Card>
              <SectionHeader title="What to Submit" />
              <ul className="space-y-3">
                {[
                  { icon: '📄', label: 'Project Report (PDF)', desc: 'Full documentation of your project progress in Phase ' + phase },
                  { icon: '📊', label: 'Presentation (PPTX)', desc: 'Slides to present during the viva evaluation' },
                ].map(item => (
                  <li key={item.icon} className="flex gap-3 items-start p-3 rounded-lg" style={{ background: '#0d2b54' }}>
                    <span className="text-xl mt-0.5">{item.icon}</span>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.label}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Submission history */}
          <Card>
            <SectionHeader title="All Phase Submissions" />
            {[1, 2, 3].map(ph => {
              const pd = data?.project?.phases?.find(p => p.phase === ph)
              const status = pd?.mentorApprovalStatus || 'not_submitted'
              const color = status === 'approved' ? 'green' : status === 'pending' ? 'amber' : status === 'disapproved' ? 'rose' : 'slate'
              return (
                <div key={ph} className="mb-5 pb-5 border-b last:border-0 last:mb-0 last:pb-0" style={{ borderColor: 'rgba(59,130,246,0.1)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-syne font-bold text-white text-sm">Phase {ph}</span>
                      {ph === phase && <Badge color="blue">Current</Badge>}
                    </div>
                    <Badge color={color as Parameters<typeof Badge>[0]['color']}>{status.replace('_', ' ')}</Badge>
                  </div>
                  {pd?.files?.length ? (
                    <div className="space-y-1.5">
                      {pd.files.map((f, i) => (
                        <div key={i} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: '#0d2b54' }}>
                          <span>{f.type === 'pdf' ? '📄' : '📊'}</span>
                          <span className="text-xs text-slate-300 flex-1">{f.name}</span>
                          <span className="text-xs text-slate-600">{new Date(f.uploadedAt).toLocaleDateString()}</span>
                          <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:text-blue-300">View</a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 italic">No files submitted</p>
                  )}
                  {pd?.mentorRemarks && (
                    <div className="mt-2 p-2 rounded-lg text-xs italic" style={{ background: 'rgba(139,92,246,0.08)', color: '#c4b5fd' }}>
                      Mentor: &quot;{pd.mentorRemarks}&quot;
                    </div>
                  )}
                </div>
              )
            })}
          </Card>
        </div>
      </div>
    </>
  )
}
