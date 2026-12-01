import mongoose from 'mongoose';

// Patient (client) account. Fields kept from the original project's user model; role 3 = patient.
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
    occupation: { type: String, default: '' },
    maritalStatus: { type: String, default: '' },
    contactNo: { type: String, required: true },
    emergencyNo: { type: String, default: '' },
    address: { type: String, default: '' },
    educationMedium: { type: String, default: '' },
    upbringingPlace: { type: String, default: '' },
    extracurriculars: { type: String, default: '' },
    currentConcerns: { type: String, default: '' },
    receivedMentalHealthServices: { type: Boolean, default: false },
    takingPsychiatricMedication: { type: Boolean, default: false },
    // Areas the patient wants help with (original registration checkboxes)
    selfCare: { type: Boolean, default: false },
    relationship: { type: Boolean, default: false },
    socialActivity: { type: Boolean, default: false },
    professional: { type: Boolean, default: false },
    groupActivity: { type: Boolean, default: false },
    assignedCounselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', default: null },
    twoFactorEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    role: { type: Number, default: 3 },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;
