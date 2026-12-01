import mongoose from 'mongoose';

// Counselor account. Fields kept from the original project's counselor model; role 2 = counselor.
const counselorSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
    specialization: { type: String, required: true },
    degree: { type: String, default: '' },
    about: { type: String, default: '' },
    maritalStatus: { type: String, default: '' },
    experience: { type: String, required: [true, 'experience is required'] },
    feesPerConsultation: { type: Number, required: [true, 'fee is required'] },
    // pending -> waiting for admin approval, approved -> visible to patients, rejected
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    // Working hours, e.g. { start: '10:00', end: '17:00' }
    timings: {
      start: { type: String, default: '10:00' },
      end: { type: String, default: '17:00' },
    },
    workingDays: { type: [String], default: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'] },
    slotDuration: { type: Number, default: 60 }, // minutes
    contactNo: { type: String, required: true },
    emergencyNo: { type: String, default: '' },
    address: { type: String, default: '' },
    available: { type: Boolean, default: true },
    twoFactorEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    role: { type: Number, default: 2 },
  },
  { timestamps: true }
);

const Counselor = mongoose.model('Counselor', counselorSchema);
export default Counselor;
