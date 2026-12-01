import mongoose from 'mongoose';

// A visit record: detailed update of the patient's condition for every session.
const sessionNoteSchema = new mongoose.Schema(
  {
    record: { type: mongoose.Schema.Types.ObjectId, ref: 'PatientRecord', required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    visitDate: { type: Date, default: Date.now },
    moodScore: { type: Number, min: 1, max: 10, default: 5 },
    condition: { type: String, default: '' }, // encrypted
    notes: { type: String, default: '' }, // encrypted
    recommendations: { type: String, default: '' }, // encrypted
    sharedWithPatient: { type: Boolean, default: false }, // only recommendations are shown when true
  },
  { timestamps: true }
);

const SessionNote = mongoose.model('SessionNote', sessionNoteSchema);
export default SessionNote;
