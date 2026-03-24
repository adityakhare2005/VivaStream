import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/db'
import Project from '@/models/Project'
import Team from '@/models/Team'
import { requireAuth } from '@/lib/auth-helper'
import { successResponse, errorResponse } from '@/lib/api-helpers'
import mongoose from 'mongoose'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['student'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()

  const team = await Team.findOne({
    members: new mongoose.Types.ObjectId(auth.user.userId),
    isActive: true,
  }).lean()
  if (!team) return errorResponse('You are not part of a team', 404)

  const project = await Project.findOne({ teamId: team._id })
  if (!project) return errorResponse('Project not found', 404)

  const phase = team.currentPhase
  const phaseData = project.phases.find(p => p.phase === phase)
  if (!phaseData) return errorResponse('Phase data not found', 404)

  // Block resubmission if mentor already approved
  if (phaseData.mentorApprovalStatus === 'approved') {
    return errorResponse('Report already approved by mentor. Resubmission not allowed.')
  }

  // Parse multipart form data
  const formData = await request.formData()
  const uploadedFiles = []

  // Ensure upload directory exists
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', team._id.toString(), `phase${phase}`)
  await mkdir(uploadDir, { recursive: true })

  for (const [fieldName, value] of formData.entries()) {
    if (value instanceof File) {
      const bytes = await value.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const safeName = value.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const filePath = path.join(uploadDir, safeName)
      await writeFile(filePath, buffer)

      const ext = safeName.split('.').pop()?.toLowerCase()
      const fileType = ext === 'pdf' ? 'pdf' : ext === 'pptx' || ext === 'ppt' ? 'pptx' : 'other'

      uploadedFiles.push({
        name: value.name,
        url: `/uploads/${team._id}/phase${phase}/${safeName}`,
        type: fileType,
        size: value.size,
        uploadedAt: new Date(),
        uploadedBy: new mongoose.Types.ObjectId(auth.user.userId),
      })
    }
  }

  if (!uploadedFiles.length) return errorResponse('No files uploaded')

  // Update project — replace files for this phase and reset approval
  await Project.findOneAndUpdate(
    { teamId: team._id, 'phases.phase': phase },
    {
      $set: {
        'phases.$.files': uploadedFiles,
        'phases.$.submittedAt': new Date(),
        'phases.$.mentorApprovalStatus': 'pending',
        'phases.$.mentorRemarks': '',
        'phases.$.mentorReviewedAt': null,
      },
    }
  )

  return successResponse({ message: 'Files submitted successfully', files: uploadedFiles }, 201)
}

// GET: fetch current phase submission status
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['student'])
  if ('error' in auth) return errorResponse(auth.error, auth.status)

  await connectDB()
  const team = await Team.findOne({
    members: new mongoose.Types.ObjectId(auth.user.userId),
    isActive: true,
  }).lean()
  if (!team) return errorResponse('Not part of a team', 404)

  const project = await Project.findOne({ teamId: team._id }).lean()
  return successResponse({ project, currentPhase: team.currentPhase })
}
