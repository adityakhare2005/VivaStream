import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ITeam extends Document {
  _id: mongoose.Types.ObjectId
  teamId: string       // e.g. "FS-VI-T156-2026"
  name: string         // Team display name
  courseId: mongoose.Types.ObjectId
  section: string      // e.g. "A", "B"
  members: mongoose.Types.ObjectId[]   // Array of User IDs (3 or 4 students)
  mentorId: mongoose.Types.ObjectId    // Faculty User ID
  currentPhase: number  // 1, 2, or 3
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const TeamSchema = new Schema<ITeam>(
  {
    teamId: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    section: { type: String, required: true, uppercase: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    currentPhase: { type: Number, default: 1, min: 1, max: 3 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

TeamSchema.index({ courseId: 1, section: 1 })

const Team: Model<ITeam> =
  mongoose.models.Team || mongoose.model<ITeam>('Team', TeamSchema)

export default Team
