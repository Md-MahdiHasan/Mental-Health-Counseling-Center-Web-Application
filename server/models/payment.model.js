import mongoose from 'mongoose';

// Payment tracking: MFS (bKash / Nagad / Rocket) and card.
const paymentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
    counselor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counselor' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'BDT' },
    method: { type: String, enum: ['bkash', 'nagad', 'rocket', 'card', 'cash'], required: true },
    accountLast4: { type: String, default: '' }, // only the last 4 digits are ever stored
    transactionId: { type: String, required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
