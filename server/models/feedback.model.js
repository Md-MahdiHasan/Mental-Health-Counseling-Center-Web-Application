import mongoose from 'mongoose';

// type 'session': patient -> counselor feedback about a session.
// type 'patient': counselor -> feedback about a patient (private to counselors and admins).
const feedbackSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['session', 'patient'], required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    rating: { type: Number, min: 1, max: 5 },
    comments: { type: String, default: '' },
  },
  { timestamps: true }
);

const Feedback = mongoose.model('Feedback', feedbackSchema);
export default Feedback;
