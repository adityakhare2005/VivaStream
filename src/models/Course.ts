import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ICourse extends Document {
  _id: mongoose.Types.ObjectId
  code: string        // e.g. "FS", "CD", "AI"
  name: string        // e.g. "Full Stack Development"
  semester: string    // e.g. "VI" (Roman numeral)
  semesterNum: number // e.g. 6
  academicYear: string // e.g. "2026"
  department: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const CourseSchema = new Schema<ICourse>(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    semester: { type: String, required: true, uppercase: true }, // Roman numeral string
    semesterNum: { type: Number, required: true, min: 1, max: 8 },
    academicYear: { type: String, required: true },
    department: { type: String, required: true, default: 'CSE' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

// Compound unique index
CourseSchema.index({ code: 1, academicYear: 1, semester: 1 }, { unique: true })

const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>('Course', CourseSchema)

export default Course
