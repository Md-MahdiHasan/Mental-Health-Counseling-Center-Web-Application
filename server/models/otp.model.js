import mongoose from 'mongoose';

// One-time codes for "forgot password" and two-factor authentication (report 5.3.4, 5.3.5).
const otpSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, enum: ['patient', 'counselor', 'admin'], required: true },
  purpose: { type: String, enum: ['reset', '2fa'], required: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Otp = mongoose.model('Otp', otpSchema);
export default Otp;
