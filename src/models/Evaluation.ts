import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IStudentGrade {
  studentId: mongoose.Types.ObjectId
  marks: number          // 0-100
  remarks: string        // Visible to next phase evaluator
  isAbsent: boolean
  gradedAt?: Date
}

export interface IEvaluation extends Document {
  _id: mongoose.Types.ObjectId
  teamId: mongoose.Types.ObjectId
  courseId: mongoose.Types.ObjectId
  evaluatorId: mongoose.Types.ObjectId
  phase: number
  status: 'pending' | 'scheduled' | 'in_progress' | 'completed' | 'rescheduled'
  scheduledDate?: string    // "YYYY-MM-DD"
  scheduledTimeSlot?: string // "09:00 AM - 12:00 PM"
  venue?: string             // "LT-6"
  completedAt?: Date
  grades: IStudentGrade[]
  rescheduledReason?: string
  createdAt: Date
  updatedAt: Date
}

const StudentGradeSchema = new Schema<IStudentGrade>({
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  marks: { type: Number, min: 0, max: 100, default: 0 },
  remarks: { type: String, default: '' },
  isAbsent: { type: Boolean, default: false },
  gradedAt: Date,
})

const EvaluationSchema = new Schema<IEvaluation>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    evaluatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    phase: { type: Number, required: true, min: 1, max: 3 },
    status: {
      type: String,
      enum: ['pending', 'scheduled', 'in_progress', 'completed', 'rescheduled'],
      default: 'pending',
    },
    scheduledDate: String,
    scheduledTimeSlot: String,
    venue: String,
    completedAt: Date,
    grades: [StudentGradeSchema],
    rescheduledReason: String,
  },
  { timestamps: true }
)

EvaluationSchema.index({ teamId: 1, phase: 1 }, { unique: true })
EvaluationSchema.index({ evaluatorId: 1, status: 1 })

const Evaluation: Model<IEvaluation> =
  mongoose.models.Evaluation ||
  mongoose.model<IEvaluation>('Evaluation', EvaluationSchema)

export default Evaluation
