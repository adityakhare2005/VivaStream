import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IVivaSlot extends Document {
  _id: mongoose.Types.ObjectId
  evaluatorId: mongoose.Types.ObjectId
  courseId: mongoose.Types.ObjectId
  phase: number
  date: string        // "YYYY-MM-DD"
  timeSlot: string    // e.g. "09:00 AM - 12:00 PM" (as given in the Excel)
  venue: string       // e.g. "LT-6", "CSIT Ground Floor Staff Room"
  durationMinutes: number
  status: 'available' | 'booked' | 'completed' | 'cancelled'
  bookedByTeamId?: mongoose.Types.ObjectId
  bookedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const VivaSlotSchema = new Schema<IVivaSlot>(
  {
    evaluatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    phase: { type: Number, required: true, min: 1, max: 3 },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },  // "09:00 AM - 12:00 PM"
    venue: { type: String, required: true },      // "LT-6", "CSIT Ground Floor Staff Room"
    durationMinutes: { type: Number, default: 30 },
    status: {
      type: String,
      enum: ['available', 'booked', 'completed', 'cancelled'],
      default: 'available',
    },
    bookedByTeamId: { type: Schema.Types.ObjectId, ref: 'Team' },
    bookedAt: Date,
  },
  { timestamps: true }
)

VivaSlotSchema.index({ evaluatorId: 1, date: 1 })
VivaSlotSchema.index({ courseId: 1, phase: 1, status: 1 })

const VivaSlot: Model<IVivaSlot> =
  mongoose.models.VivaSlot ||
  mongoose.model<IVivaSlot>('VivaSlot', VivaSlotSchema)

export default VivaSlot
