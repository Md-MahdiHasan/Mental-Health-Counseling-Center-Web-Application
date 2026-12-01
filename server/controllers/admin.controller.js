import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import User from '../models/user.model.js';
import Counselor from '../models/counselor.model.js';
import Admin from '../models/admin.model.js';
import Appointment from '../models/appointment.model.js';
import Payment from '../models/payment.model.js';
import Feedback from '../models/feedback.model.js';
import PatientRecord from '../models/patientRecord.model.js';
import SessionNote from '../models/sessionNote.model.js';
import Message from '../models/message.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { emailOrUsernameTaken, sanitize } from '../utils/accounts.js';
import { saveImage } from '../middleware/upload.js';
import { notify } from '../utils/notify.js';
import { generateSlots } from '../utils/slots.js';
import { PASSWORD_RULE } from './auth.controller.js';
import { deletePatientData } from './account.controller.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const validId = (id, next, what = 'Item') => {
  if (!mongoose.isValidObjectId(id)) { next(errorHandler(404, `${what} not found`)); return false; }
  return true;
};

// GET /api/admin/stats  (dashboard + analytics)
export const stats = asyncHandler(async (req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);
  const [patients, counselors, pendingCounselors, byStatus, revenue, pendingPayments, trend, topCounselors, latest] = await Promise.all([
    User.countDocuments(),
    Counselor.countDocuments({ status: 'approved' }),
    Counselor.countDocuments({ status: 'pending' }),
    Appointment.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Payment.countDocuments({ status: 'pending' }),
    Appointment.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Feedback.aggregate([
      { $match: { type: 'session' } },
      { $group: { _id: '$counselor', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
      { $sort: { avg: -1, n: -1 } }, { $limit: 5 },
      { $lookup: { from: 'counselors', localField: '_id', foreignField: '_id', as: 'c' } },
      { $unwind: '$c' },
      { $project: { name: '$c.name', image: '$c.image', specialization: '$c.specialization', avg: { $round: ['$avg', 1] }, n: 1 } },
    ]),
    Appointment.find().populate('patient', 'name image').populate('counselor', 'name').sort({ createdAt: -1 }).limit(6).lean(),
  ]);
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({ month: key, count: trend.find((t) => t._id === key)?.n || 0 });
  }
  res.json({
    success: true,
    stats: {
      patients, counselors, pendingCounselors, pendingPayments,
      revenue: revenue[0]?.total || 0,
      appointments: Object.fromEntries(byStatus.map((r) => [r._id, r.n])),
    },
    trend: months,
    topCounselors,
    latest,
  });
});

/* ------------------------------- Patients ------------------------------- */
export const listPatients = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.search) {
    const r = new RegExp(escapeRegex(String(req.query.search)), 'i');
    q.$or = [{ name: r }, { email: r }, { username: r }, { contactNo: r }];
  }
  const list = await User.find(q).select('-password').populate('assignedCounselor', 'name').sort({ createdAt: -1 }).lean();
  res.json({ success: true, patients: list });
});

export const getPatient = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Patient')) return;
  const [patient, appointments, payments, record, visits] = await Promise.all([
    User.findById(req.params.id).select('-password').populate('assignedCounselor', 'name').lean(),
    Appointment.find({ patient: req.params.id }).populate('counselor', 'name').sort({ slotDate: -1 }).lean(),
    Payment.find({ patient: req.params.id }).sort({ createdAt: -1 }).lean(),
    PatientRecord.findOne({ patient: req.params.id }).select('priority riskLevel counselor').populate('counselor', 'name').lean(),
    SessionNote.countDocuments({ patient: req.params.id }),
  ]);
  if (!patient) return next(errorHandler(404, 'Patient not found'));
  // Admins see administrative data only; clinical notes stay with counselors (privacy).
  res.json({ success: true, patient, appointments, payments, record, visits });
});

// PATCH /api/admin/patients/:id/assign  { counselorId }  (counselorAssignments)
export const assignCounselor = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Patient')) return;
  const { counselorId } = req.body;
  let counselor = null;
  if (counselorId) {
    if (!mongoose.isValidObjectId(counselorId)) return next(errorHandler(400, 'Invalid counselor'));
    counselor = await Counselor.findOne({ _id: counselorId, status: 'approved' });
    if (!counselor) return next(errorHandler(404, 'Counselor not found'));
  }
  const p = await User.findByIdAndUpdate(req.params.id, { assignedCounselor: counselor?._id || null }, { new: true });
  if (!p) return next(errorHandler(404, 'Patient not found'));
  if (counselor) {
    await PatientRecord.findOneAndUpdate({ patient: p._id }, { counselor: counselor._id }, { upsert: true });
    await notify(p._id, 'patient', 'Counselor assigned', `${counselor.name} is now your assigned counselor.`, '/patient');
    await notify(counselor._id, 'counselor', 'New patient assigned', `${p.name} has been assigned to you.`, `/counselor/patients/${p._id}`);
  }
  res.json({ success: true, message: counselor ? `Assigned to ${counselor.name}` : 'Assignment removed' });
});

export const setPatientActive = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Patient')) return;
  const p = await User.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true });
  if (!p) return next(errorHandler(404, 'Patient not found'));
  res.json({ success: true, message: p.isActive ? 'Patient account activated' : 'Patient account deactivated' });
});

export const deletePatient = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Patient')) return;
  await deletePatientData(req.params.id);
  res.json({ success: true, message: 'Patient and related data deleted' });
});

/* ------------------------------- Counselors ------------------------------- */
export const listCounselors = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  const list = await Counselor.find(q).select('-password').sort({ status: 1, createdAt: -1 }).lean();
  res.json({ success: true, counselors: list });
});

// POST /api/admin/counselors (multipart) — "admin registering counselor" (report 7.13)
export const createCounselor = asyncHandler(async (req, res, next) => {
  const b = req.body;
  for (const f of ['name', 'username', 'email', 'password', 'age', 'gender', 'specialization', 'experience', 'feesPerConsultation', 'contactNo']) {
    if (!b[f]) return next(errorHandler(400, `${f} is required`));
  }
  if (!PASSWORD_RULE.test(b.password)) return next(errorHandler(400, 'Password must be at least 8 characters and include a letter and a number'));
  if (await emailOrUsernameTaken(b.email, b.username)) return next(errorHandler(409, 'Email or username is already in use'));
  const image = (await saveImage(req.file)) || '';
  let workingDays;
  try { workingDays = b.workingDays ? JSON.parse(b.workingDays) : undefined; } catch { workingDays = undefined; }
  const c = await Counselor.create({
    username: b.username, email: b.email, password: bcryptjs.hashSync(b.password, 10), name: b.name, image,
    age: b.age, gender: b.gender, specialization: b.specialization, degree: b.degree, about: b.about,
    experience: b.experience, feesPerConsultation: b.feesPerConsultation, contactNo: b.contactNo,
    emergencyNo: b.emergencyNo, address: b.address, maritalStatus: b.maritalStatus, status: 'approved',
    timings: { start: b.start || '10:00', end: b.end || '17:00' },
    ...(workingDays ? { workingDays } : {}),
    slotDuration: Number(b.slotDuration) || 60,
  });
  res.status(201).json({ success: true, message: 'Counselor added successfully', counselor: sanitize(c) });
});

export const setCounselorStatus = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Counselor')) return;
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) return next(errorHandler(400, 'Invalid status'));
  const c = await Counselor.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!c) return next(errorHandler(404, 'Counselor not found'));
  if (status === 'approved') await notify(c._id, 'counselor', 'Welcome aboard', 'Your counselor account has been approved.', '/counselor');
  res.json({ success: true, message: `Counselor ${status}` });
});

export const toggleCounselorAvailability = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Counselor')) return;
  const c = await Counselor.findById(req.params.id);
  if (!c) return next(errorHandler(404, 'Counselor not found'));
  c.available = !c.available;
  await c.save();
  res.json({ success: true, message: `Availability ${c.available ? 'on' : 'off'}`, available: c.available });
});

export const setCounselorActive = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Counselor')) return;
  const c = await Counselor.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true });
  if (!c) return next(errorHandler(404, 'Counselor not found'));
  res.json({ success: true, message: c.isActive ? 'Counselor activated' : 'Counselor deactivated' });
});

export const deleteCounselor = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Counselor')) return;
  const active = await Appointment.countDocuments({ counselor: req.params.id, active: true });
  if (active) return next(errorHandler(400, `This counselor has ${active} open appointment(s). Reassign or cancel them first, or deactivate the account instead.`));
  await Counselor.findByIdAndDelete(req.params.id);
  await Message.deleteMany({ counselor: req.params.id });
  res.json({ success: true, message: 'Counselor deleted' });
});

/* ------------------------------- Appointments ------------------------------- */
export const listAppointments = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.counselor && mongoose.isValidObjectId(req.query.counselor)) q.counselor = req.query.counselor;
  if (req.query.from) q.slotDate = { ...(q.slotDate || {}), $gte: req.query.from };
  if (req.query.to) q.slotDate = { ...(q.slotDate || {}), $lte: req.query.to };
  const list = await Appointment.find(q)
    .populate('patient', 'name image email contactNo')
    .populate('counselor', 'name image specialization')
    .populate('reassignedFrom', 'name')
    .sort({ slotDate: -1, slotTime: -1 }).lean();
  res.json({ success: true, appointments: list });
});

async function loadAppt(req, next) {
  if (!validId(req.params.id, next, 'Appointment')) return null;
  const a = await Appointment.findById(req.params.id).populate('counselor', 'name').populate('patient', 'name');
  if (!a) { next(errorHandler(404, 'Appointment not found')); return null; }
  return a;
}

export const decideAppointment = asyncHandler(async (req, res, next) => {
  const a = await loadAppt(req, next);
  if (!a) return;
  const { decision, note } = req.body;
  if (!['approved', 'rejected'].includes(decision)) return next(errorHandler(400, 'Decision must be approved or rejected'));
  if (a.status !== 'pending') return next(errorHandler(400, `This request is already ${a.status}`));
  a.status = decision;
  a.decisionNote = String(note || '').slice(0, 500);
  a.decidedBy = { role: 'admin', id: req.auth.id, at: new Date() };
  await a.save();
  if (decision === 'approved') {
    await PatientRecord.findOneAndUpdate({ patient: a.patient._id }, { $setOnInsert: { counselor: a.counselor._id } }, { upsert: true });
  }
  await notify(a.patient._id, 'patient', `Appointment ${decision}`, `Your request with ${a.counselor.name} on ${a.slotDate} at ${a.slotTime} was ${decision}.`, '/patient/appointments');
  await notify(a.counselor._id, 'counselor', `Appointment ${decision} by admin`, `${a.patient.name} on ${a.slotDate} at ${a.slotTime}.`, '/counselor/appointments');
  res.json({ success: true, message: `Appointment ${decision}` });
});

// PATCH /api/admin/appointments/:id/reassign  { counselorId, slotDate?, slotTime? }
export const reassignAppointment = asyncHandler(async (req, res, next) => {
  const a = await loadAppt(req, next);
  if (!a) return;
  if (!['pending', 'approved'].includes(a.status)) return next(errorHandler(400, 'Only open appointments can be reassigned'));
  const { counselorId } = req.body;
  if (!mongoose.isValidObjectId(counselorId)) return next(errorHandler(400, 'Choose a counselor'));
  if (String(a.counselor._id) === String(counselorId)) return next(errorHandler(400, 'Choose a different counselor'));
  const c = await Counselor.findOne({ _id: counselorId, status: 'approved', isActive: true });
  if (!c) return next(errorHandler(404, 'Counselor not found'));
  const slotDate = req.body.slotDate || a.slotDate;
  const slotTime = req.body.slotTime || a.slotTime;
  if (!generateSlots(c, slotDate).includes(slotTime)) {
    return next(errorHandler(400, `${c.name} does not work at ${slotDate} ${slotTime}. Pick one of their open slots.`));
  }
  const old = a.counselor;
  a.reassignedFrom = old._id;
  a.counselor = c._id;
  a.slotDate = slotDate;
  a.slotTime = slotTime;
  a.amount = c.feesPerConsultation;
  try {
    await a.save();
  } catch (e) {
    if (e.code === 11000) return next(errorHandler(409, `${c.name} is already booked at that time`));
    throw e;
  }
  await notify(a.patient._id, 'patient', 'Counselor changed', `Your session on ${slotDate} at ${slotTime} is now with ${c.name}.`, '/patient/appointments');
  await notify(old._id, 'counselor', 'Appointment reassigned', `${a.patient.name}'s session was reassigned to another counselor.`, '/counselor/appointments');
  await notify(c._id, 'counselor', 'Appointment assigned to you', `${a.patient.name} on ${slotDate} at ${slotTime}.`, '/counselor/appointments');
  res.json({ success: true, message: `Reassigned to ${c.name}` });
});

export const cancelAppointment = asyncHandler(async (req, res, next) => {
  const a = await loadAppt(req, next);
  if (!a) return;
  if (!['pending', 'approved'].includes(a.status)) return next(errorHandler(400, 'This appointment cannot be cancelled'));
  a.status = 'cancelled';
  a.cancelledBy = 'admin';
  a.decisionNote = String(req.body.note || '').slice(0, 500);
  await a.save();
  await notify(a.patient._id, 'patient', 'Appointment cancelled', `Your session on ${a.slotDate} at ${a.slotTime} was cancelled by the center.`, '/patient/appointments');
  await notify(a.counselor._id, 'counselor', 'Appointment cancelled', `${a.patient.name} on ${a.slotDate} at ${a.slotTime} was cancelled by an admin.`, '/counselor/appointments');
  res.json({ success: true, message: 'Appointment cancelled' });
});

/* ------------------------------- Payments ------------------------------- */
export const listPayments = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.method) q.method = req.query.method;
  const list = await Payment.find(q).populate('patient', 'name email').populate('counselor', 'name')
    .populate('appointment', 'slotDate slotTime status').sort({ createdAt: -1 }).lean();
  res.json({ success: true, payments: list });
});

// PATCH /api/admin/payments/:id  { status: 'paid'|'failed'|'refunded', note }
export const updatePayment = asyncHandler(async (req, res, next) => {
  if (!validId(req.params.id, next, 'Payment')) return;
  const { status, note } = req.body;
  if (!['paid', 'failed', 'refunded'].includes(status)) return next(errorHandler(400, 'Invalid status'));
  const p = await Payment.findById(req.params.id);
  if (!p) return next(errorHandler(404, 'Payment not found'));
  p.status = status;
  p.note = String(note || p.note || '').slice(0, 300);
  p.verifiedBy = req.auth.id;
  await p.save();
  await Appointment.findByIdAndUpdate(p.appointment, { isPaid: status === 'paid' });
  const msg = { paid: 'was verified', failed: 'could not be verified', refunded: 'was refunded' }[status];
  await notify(p.patient, 'patient', 'Payment update', `Your payment ${p.transactionId} ${msg}.`, '/patient/payments');
  res.json({ success: true, message: `Payment marked ${status}` });
});

/* ------------------------------- Feedback & admins ------------------------------- */
export const listFeedback = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.type) q.type = req.query.type;
  const list = await Feedback.find(q).populate('patient', 'name').populate('counselor', 'name')
    .populate('appointment', 'slotDate').sort({ createdAt: -1 }).lean();
  res.json({ success: true, feedback: list });
});

export const listAdmins = asyncHandler(async (req, res) => {
  res.json({ success: true, admins: await Admin.find().select('-password').sort({ createdAt: 1 }).lean() });
});

export const createAdmin = asyncHandler(async (req, res, next) => {
  const b = req.body;
  if (!b.name || !b.username || !b.email || !b.password) return next(errorHandler(400, 'Name, username, email and password are required'));
  if (!PASSWORD_RULE.test(b.password)) return next(errorHandler(400, 'Password must be at least 8 characters and include a letter and a number'));
  if (await emailOrUsernameTaken(b.email, b.username)) return next(errorHandler(409, 'Email or username is already in use'));
  const a = await Admin.create({
    name: b.name, username: b.username, email: b.email, password: bcryptjs.hashSync(b.password, 10),
    dob: b.dob, contactNo: b.contactNo, qualifications: b.qualifications, degree: b.degree,
    emergencyNo: b.emergencyNo, address: b.address,
  });
  res.status(201).json({ success: true, message: 'Administrator created', admin: sanitize(a) });
});

/* ------------------------------- CSV export (replaces the Excel workflow) ------------------------------- */
const csv = (rows) => rows.map((r) => r.map((v) => {
  const s = v === null || v === undefined ? '' : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // guard against spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}).join(',')).join('\n');

export const exportCsv = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  let rows;
  if (type === 'patients') {
    const list = await User.find().populate('assignedCounselor', 'name').lean();
    rows = [['Name', 'Username', 'Email', 'Age', 'Gender', 'Contact', 'Emergency', 'Occupation', 'Assigned counselor', 'Active', 'Joined'],
      ...list.map((u) => [u.name, u.username, u.email, u.age, u.gender, u.contactNo, u.emergencyNo, u.occupation, u.assignedCounselor?.name, u.isActive, u.createdAt?.toISOString().slice(0, 10)])];
  } else if (type === 'appointments') {
    const list = await Appointment.find().populate('patient', 'name').populate('counselor', 'name').sort({ slotDate: -1 }).lean();
    rows = [['Date', 'Time', 'Patient', 'Counselor', 'Mode', 'Status', 'Fee', 'Paid', 'Requested on'],
      ...list.map((a) => [a.slotDate, a.slotTime, a.patient?.name, a.counselor?.name, a.mode, a.status, a.amount, a.isPaid, a.createdAt?.toISOString().slice(0, 10)])];
  } else if (type === 'payments') {
    const list = await Payment.find().populate('patient', 'name').populate('counselor', 'name').sort({ createdAt: -1 }).lean();
    rows = [['Date', 'Patient', 'Counselor', 'Amount', 'Currency', 'Method', 'Account (last 4)', 'Transaction ID', 'Status'],
      ...list.map((p) => [p.createdAt?.toISOString().slice(0, 10), p.patient?.name, p.counselor?.name, p.amount, p.currency, p.method, p.accountLast4, p.transactionId, p.status])];
  } else if (type === 'counselors') {
    const list = await Counselor.find().lean();
    rows = [['Name', 'Email', 'Specialization', 'Experience', 'Fee', 'Status', 'Available', 'Contact'],
      ...list.map((c) => [c.name, c.email, c.specialization, c.experience, c.feesPerConsultation, c.status, c.available, c.contactNo])];
  } else return next(errorHandler(404, 'Unknown export'));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(`﻿${csv(rows)}`);
});
