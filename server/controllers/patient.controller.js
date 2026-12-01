import mongoose from 'mongoose';
import Counselor from '../models/counselor.model.js';
import Appointment from '../models/appointment.model.js';
import Payment from '../models/payment.model.js';
import Feedback from '../models/feedback.model.js';
import PatientRecord from '../models/patientRecord.model.js';
import SessionNote from '../models/sessionNote.model.js';
import Admin from '../models/admin.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { generateSlots, isValidDateStr, slotDateTime } from '../utils/slots.js';
import { notify } from '../utils/notify.js';
import { decrypt } from '../utils/crypto.js';

const notifyAdmins = async (title, msg, link) => {
  const admins = await Admin.find().select('_id');
  await Promise.all(admins.map((a) => notify(a._id, 'admin', title, msg, link)));
};

async function ownAppointment(req, next) {
  if (!mongoose.isValidObjectId(req.params.id)) { next(errorHandler(404, 'Appointment not found')); return null; }
  const a = await Appointment.findOne({ _id: req.params.id, patient: req.auth.id });
  if (!a) { next(errorHandler(404, 'Appointment not found')); return null; }
  return a;
}

// POST /api/patient/appointments  { counselorId, slotDate, slotTime, reason, mode }
export const requestAppointment = asyncHandler(async (req, res, next) => {
  const { counselorId, slotDate, slotTime, reason, mode } = req.body;
  if (!mongoose.isValidObjectId(counselorId)) return next(errorHandler(400, 'Please choose a counselor'));
  if (!isValidDateStr(slotDate) || !/^\d{2}:\d{2}$/.test(slotTime || '')) return next(errorHandler(400, 'Please choose a date and time slot'));
  const c = await Counselor.findById(counselorId);
  if (!c || c.status !== 'approved' || !c.isActive) return next(errorHandler(404, 'Counselor not found'));
  if (!c.available) return next(errorHandler(400, 'This counselor is not taking appointments right now'));
  if (!generateSlots(c, slotDate).includes(slotTime)) return next(errorHandler(400, 'That time is not one of the counselor\'s open slots'));

  const open = await Appointment.countDocuments({ patient: req.auth.id, active: true });
  if (open >= 5) return next(errorHandler(400, 'You already have 5 open appointment requests. Please wait for them to be handled.'));

  let appt;
  try {
    appt = await Appointment.create({
      patient: req.auth.id, counselor: c._id, slotDate, slotTime, reason: (reason || '').slice(0, 1000),
      mode: mode === 'online' ? 'online' : 'in-person', amount: c.feesPerConsultation,
    });
  } catch (e) {
    if (e.code === 11000) return next(errorHandler(409, 'Sorry, that slot was just taken. Please pick another time.'));
    throw e;
  }
  const who = req.auth.account.name;
  await notify(c._id, 'counselor', 'New appointment request', `${who} requested ${slotDate} at ${slotTime}.`, '/counselor/appointments');
  await notifyAdmins('New appointment request', `${who} requested ${c.name} on ${slotDate} at ${slotTime}.`, '/admin/appointments');
  res.status(201).json({ success: true, message: 'Request sent. You will be notified when it is approved.', appointment: appt });
});

// GET /api/patient/appointments
export const myAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patient: req.auth.id })
    .populate('counselor', 'name image specialization feesPerConsultation')
    .sort({ slotDate: -1, slotTime: -1 }).lean();
  res.json({ success: true, appointments });
});

// PATCH /api/patient/appointments/:id/cancel
export const cancelAppointment = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  if (!['pending', 'approved'].includes(a.status)) return next(errorHandler(400, 'This appointment can no longer be cancelled'));
  a.status = 'cancelled';
  a.cancelledBy = 'patient';
  await a.save();
  if (a.isPaid) await Payment.updateMany({ appointment: a._id, status: 'paid' }, { note: 'Appointment cancelled by patient; refund pending' });
  await notify(a.counselor, 'counselor', 'Appointment cancelled', `${req.auth.account.name} cancelled ${a.slotDate} at ${a.slotTime}.`, '/counselor/appointments');
  res.json({ success: true, message: 'Appointment cancelled. The slot is open for others again.' });
});

const luhn = (num) => {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i -= 1) {
    let d = Number(num[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
};

// POST /api/patient/appointments/:id/pay  { method, accountNumber, transactionId, cardNumber, expiry, cvc }
// Simulated payment: MFS payments are recorded with the patient's transaction ID and verified by an admin;
// card payments are validated and marked paid (a real gateway like SSLCommerz/Stripe would plug in here).
export const payAppointment = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  if (a.status !== 'approved' && a.status !== 'completed') return next(errorHandler(400, 'You can pay once the appointment is approved'));
  if (a.isPaid) return next(errorHandler(400, 'This appointment is already paid'));
  const pending = await Payment.findOne({ appointment: a._id, status: 'pending' });
  if (pending) return next(errorHandler(400, 'A payment for this appointment is waiting for verification'));

  const { method } = req.body;
  let accountLast4 = '';
  let transactionId;
  let status = 'pending';
  if (['bkash', 'nagad', 'rocket'].includes(method)) {
    const acc = String(req.body.accountNumber || '').replace(/\D/g, '');
    if (!/^01\d{9}$/.test(acc)) return next(errorHandler(400, 'Enter a valid 11-digit mobile wallet number (01XXXXXXXXX)'));
    transactionId = String(req.body.transactionId || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(transactionId)) return next(errorHandler(400, 'Enter the 8-12 character transaction ID from your wallet'));
    accountLast4 = acc.slice(-4);
  } else if (method === 'card') {
    const card = String(req.body.cardNumber || '').replace(/\D/g, '');
    if (card.length < 13 || card.length > 19 || !luhn(card)) return next(errorHandler(400, 'Card number is not valid'));
    const [mm, yy] = String(req.body.expiry || '').split('/').map((x) => Number(x));
    const exp = new Date(2000 + yy, mm, 0, 23, 59);
    if (!mm || mm > 12 || !yy || exp < new Date()) return next(errorHandler(400, 'Card expiry is not valid'));
    if (!/^\d{3,4}$/.test(String(req.body.cvc || ''))) return next(errorHandler(400, 'CVC is not valid'));
    accountLast4 = card.slice(-4);
    transactionId = `CARD${Date.now().toString(36).toUpperCase()}`;
    status = 'paid';
  } else {
    return next(errorHandler(400, 'Choose bKash, Nagad, Rocket or card'));
  }

  const payment = await Payment.create({
    patient: req.auth.id, appointment: a._id, counselor: a.counselor, amount: a.amount,
    currency: process.env.CURRENCY || 'BDT', method, accountLast4, transactionId, status,
  });
  if (status === 'paid') { a.isPaid = true; await a.save(); }
  else await notifyAdmins('Payment to verify', `${req.auth.account.name} paid ${a.amount} via ${method} (TrxID ${transactionId}).`, '/admin/payments');
  res.status(201).json({
    success: true,
    message: status === 'paid' ? 'Payment successful' : 'Payment submitted. An administrator will verify the transaction.',
    payment,
  });
});

// GET /api/patient/payments  (payment history)
export const myPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ patient: req.auth.id })
    .populate({ path: 'appointment', select: 'slotDate slotTime' })
    .populate('counselor', 'name').sort({ createdAt: -1 }).lean();
  res.json({ success: true, payments });
});

// POST /api/patient/appointments/:id/feedback  { rating, comments }
export const giveFeedback = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  if (a.status !== 'completed') return next(errorHandler(400, 'You can leave feedback after the session is completed'));
  if (a.feedbackGiven) return next(errorHandler(400, 'You already left feedback for this session'));
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) return next(errorHandler(400, 'Rating must be between 1 and 5'));
  const fb = await Feedback.create({
    type: 'session', patient: req.auth.id, counselor: a.counselor, appointment: a._id,
    rating, comments: String(req.body.comments || '').slice(0, 2000),
  });
  a.feedbackGiven = true;
  await a.save();
  await notify(a.counselor, 'counselor', 'New feedback', `You received a ${rating}-star review.`, '/counselor/feedback');
  res.status(201).json({ success: true, message: 'Thank you for your feedback', feedback: fb });
});

// GET /api/patient/record  -> visit history + recommendations the counselor chose to share
export const myRecord = asyncHandler(async (req, res) => {
  const record = await PatientRecord.findOne({ patient: req.auth.id }).populate('counselor', 'name specialization image').lean();
  const notes = await SessionNote.find({ patient: req.auth.id }).populate('counselor', 'name').sort({ visitDate: -1 }).lean();
  res.json({
    success: true,
    counselor: record?.counselor || null,
    visits: notes.map((n) => ({
      _id: n._id, visitDate: n.visitDate, counselor: n.counselor?.name,
      recommendations: n.sharedWithPatient ? decrypt(n.recommendations) : null,
    })),
  });
});

// GET /api/patient/dashboard
export const patientDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const all = await Appointment.find({ patient: req.auth.id }).populate('counselor', 'name image specialization').lean();
  const upcoming = all
    .filter((a) => ['pending', 'approved'].includes(a.status) && slotDateTime(a.slotDate, a.slotTime) > now)
    .sort((x, y) => slotDateTime(x.slotDate, x.slotTime) - slotDateTime(y.slotDate, y.slotTime));
  const paid = await Payment.aggregate([
    { $match: { patient: new mongoose.Types.ObjectId(req.auth.id), status: 'paid' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  res.json({
    success: true,
    stats: {
      total: all.length,
      completed: all.filter((a) => a.status === 'completed').length,
      pending: all.filter((a) => a.status === 'pending').length,
      unpaid: all.filter((a) => ['approved', 'completed'].includes(a.status) && !a.isPaid).length,
      totalPaid: paid[0]?.total || 0,
    },
    upcoming: upcoming.slice(0, 5),
  });
});
