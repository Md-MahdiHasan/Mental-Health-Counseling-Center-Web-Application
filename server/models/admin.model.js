import mongoose from 'mongoose';

// Administrator account. Fields kept from the original project's admin model; role 1 = admin.
const adminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    dob: { type: String, default: '' },
    contactNo: { type: String, default: '' },
    qualifications: { type: String, default: '' },
    degree: { type: String, default: '' },
    emergencyNo: { type: String, default: '' },
    address: { type: String, default: '' },
    twoFactorEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    role: { type: Number, default: 1 },
  },
  { timestamps: true }
);

const Admin = mongoose.model('Admin', adminSchema);
export default Admin;
