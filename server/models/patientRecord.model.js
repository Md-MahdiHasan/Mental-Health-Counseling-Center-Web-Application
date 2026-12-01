import mongoose from 'mongoose';

// One record per patient; many SessionNotes (visits) hang off it (report: PatientRecord 1 -- * SessionNotes).
const patientRecordSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', default: null },
    priority: { type: Number, min: 1, max: 5, default: 3 }, // 1 = most urgent
    riskLevel: { type: String, enum: ['low', 'moderate', 'high'], default: 'low' },
    medicalHistory: { type: String, default: '' }, // encrypted
    currentCondition: { type: String, default: '' }, // encrypted
  },
  { timestamps: true }
);

const PatientRecord = mongoose.model('PatientRecord', patientRecordSchema);
export default PatientRecord;
