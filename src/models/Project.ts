import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IProjectFile {
  name: string
  url: string
  type: 'pdf' | 'pptx' | 'other'
  size?: number
  uploadedAt: Date
  uploadedBy: mongoose.Types.ObjectId
}

export interface IPhaseSubmission {
  phase: number
  files: IProjectFile[]
  submittedAt?: Date
  mentorApprovalStatus: 'not_submitted' | 'pending' | 'approved' | 'disapproved'
  mentorRemarks?: string
  mentorReviewedAt?: Date
}

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId
  teamId: mongoose.Types.ObjectId
  title: string
  description: string
  phases: IPhaseSubmission[]
  status: 'ongoing' | 'completed'
  createdAt: Date
  updatedAt: Date
}

const ProjectFileSchema = new Schema<IProjectFile>({
  name: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String, enum: ['pdf', 'pptx', 'other'], required: true },
  size: Number,
  uploadedAt: { type: Date, default: Date.now },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
})

const PhaseSubmissionSchema = new Schema<IPhaseSubmission>({
  phase: { type: Number, required: true, min: 1, max: 3 },
  files: [ProjectFileSchema],
  submittedAt: Date,
  mentorApprovalStatus: {
    type: String,
    enum: ['not_submitted', 'pending', 'approved', 'disapproved'],
    default: 'not_submitted',
  },
  mentorRemarks: String,
  mentorReviewedAt: Date,
})

const ProjectSchema = new Schema<IProject>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    phases: {
      type: [PhaseSubmissionSchema],
      default: [
        { phase: 1, files: [], mentorApprovalStatus: 'not_submitted' },
        { phase: 2, files: [], mentorApprovalStatus: 'not_submitted' },
        { phase: 3, files: [], mentorApprovalStatus: 'not_submitted' },
      ],
    },
    status: { type: String, enum: ['ongoing', 'completed'], default: 'ongoing' },
  },
  { timestamps: true }
)

const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema)

export default Project
