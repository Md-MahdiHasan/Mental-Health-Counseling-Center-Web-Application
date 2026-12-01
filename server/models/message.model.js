import mongoose from 'mongoose';

// Secure patient <-> counselor messaging.
const messageSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor', required: true },
    senderRole: { type: String, enum: ['patient', 'counselor'], required: true },
    text: { type: String, required: true, maxlength: 4000 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);
messageSchema.index({ patient: 1, counselor: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);
export default Message;
