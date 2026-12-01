import mongoose from 'mongoose';

export const ACTIVE_STATUSES = ['pending', 'approved'];

// Request-based scheduling (report section 6.5): patient requests a slot,
// counselor or admin approves / rejects, admin can reassign to another counselor.
const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', required: true },
    slotDate: { type: String, required: true }, // YYYY-MM-DD
    slotTime: { type: String, required: true }, // HH:mm (24h)
    mode: { type: String, enum: ['in-person', 'online'], default: 'in-person' },
    reason: { type: String, default: '' },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
    },
    // true while the slot is held (pending or approved); a unique index stops double booking
    active: { type: Boolean, default: true },
    decisionNote: { type: String, default: '' },
    decidedBy: { role: String, id: mongoose.Schema.Types.ObjectId, at: Date },
    cancelledBy: { type: String, default: '' },
    reassignedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', default: null },
    isPaid: { type: Boolean, default: false },
    feedbackGiven: { type: Boolean, default: false },
  },
  { timestamps: true }
);

appointmentSchema.pre('save', function (next) {
  this.active = ACTIVE_STATUSES.includes(this.status);
  next();
});

appointmentSchema.index(
  { counselor: 1, slotDate: 1, slotTime: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
