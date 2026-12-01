import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Appointment from '../models/appointment.model.js';
import PatientRecord from '../models/patientRecord.model.js';
import SessionNote from '../models/sessionNote.model.js';
import Feedback from '../models/feedback.model.js';
import Payment from '../models/payment.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { encrypt, decrypt } from '../utils/crypto.js';
import { notify } from '../utils/notify.js';
import { slotDateTime } from '../utils/slots.js';

const oid = (s) => new mongoose.Types.ObjectId(s);

async function ownAppointment(req, next) {
  if (!mongoose.isValidObjectId(req.params.id)) { next(errorHandler(404, 'Appointment not found')); return null; }
  const a = await Appointment.findOne({ _id: req.params.id, counselor: req.auth.id });
  if (!a) { next(errorHandler(404, 'Appointment not found')); return null; }
  return a;
}

// A counselor can only see patients they have an appointment with, or who are assigned to them.
async function canAccessPatient(counselorId, patientId) {
  if (!mongoose.isValidObjectId(patientId)) return false;
  const [appt, assigned, rec] = await Promise.all([
    Appointment.exists({ counselor: counselorId, patient: patientId, status: { $in: ['pending', 'approved', 'completed'] } }),
    User.exists({ _id: patientId, assignedCounselor: counselorId }),
    PatientRecord.exists({ patient: patientId, counselor: counselorId }),
  ]);
  return Boolean(appt || assigned || rec);
}

async function ensureRecord(patientId, counselorId) {
  let rec = await PatientRecord.findOne({ patient: patientId });
  if (!rec) rec = await PatientRecord.create({ patient: patientId, counselor: counselorId });
  else if (!rec.counselor) { rec.counselor = counselorId; await rec.save(); }
  return rec;
}

const decryptNote = (n) => ({
  ...n,
  condition: decrypt(n.condition),
  notes: decrypt(n.notes),
  recommendations: decrypt(n.recommendations),
});

// GET /api/counselor/dashboard
export const dashboard = asyncHandler(async (req, res) => {
  const id = oid(req.auth.id);
  const today = new Date().toISOString().slice(0, 10);
  const [byStatus, todays, ratings, patients, earnings] = await Promise.all([
    Appointment.aggregate([{ $match: { counselor: id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Appointment.find({ counselor: id, slotDate: today, status: 'approved' }).populate('patient', 'name image').sort({ slotTime: 1 }).lean(),
    Feedback.aggregate([{ $match: { counselor: id, type: 'session' } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]),
    Appointment.distinct('patient', { counselor: id, status: { $in: ['approved', 'completed'] } }),
    Payment.aggregate([{ $match: { counselor: id, status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);
  const s = Object.fromEntries(byStatus.map((r) => [r._id, r.n]));
  const pendingList = await Appointment.find({ counselor: id, status: 'pending' }).populate('patient', 'name image age gender')
    .sort({ slotDate: 1, slotTime: 1 }).limit(5).lean();
  res.json({
    success: true,
    stats: {
      pending: s.pending || 0, approved: s.approved || 0, completed: s.completed || 0,
      patients: patients.length, rating: ratings[0] ? Math.round(ratings[0].avg * 10) / 10 : null,
      reviews: ratings[0]?.n || 0, earnings: earnings[0]?.total || 0,
    },
    today: todays,
    pendingRequests: pendingList,
  });
});

// GET /api/counselor/appointments?status=
export const appointments = asyncHandler(async (req, res) => {
  const q = { counselor: req.auth.id };
  if (req.query.status) q.status = req.query.status;
  const list = await Appointment.find(q).populate('patient', 'name image age gender contactNo')
    .sort({ slotDate: -1, slotTime: -1 }).lean();
  res.json({ success: true, appointments: list });
});

// PATCH /api/counselor/appointments/:id/decision  { decision: 'approved'|'rejected', note }
export const decide = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  const { decision, note } = req.body;
  if (!['approved', 'rejected'].includes(decision)) return next(errorHandler(400, 'Decision must be approved or rejected'));
  if (a.status !== 'pending') return next(errorHandler(400, `This request is already ${a.status}`));
  a.status = decision;
  a.decisionNote = String(note || '').slice(0, 500);
  a.decidedBy = { role: 'counselor', id: req.auth.id, at: new Date() };
  await a.save();
  if (decision === 'approved') await ensureRecord(a.patient, req.auth.id);
  await notify(a.patient, 'patient', `Appointment ${decision}`,
    `${req.auth.account.name} ${decision} your request for ${a.slotDate} at ${a.slotTime}.${a.decisionNote ? ` Note: ${a.decisionNote}` : ''}`,
    '/patient/appointments');
  res.json({ success: true, message: `Appointment ${decision}`, appointment: a });
});

// PATCH /api/counselor/appointments/:id/complete
export const complete = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  if (a.status !== 'approved') return next(errorHandler(400, 'Only approved appointments can be completed'));
  if (slotDateTime(a.slotDate, a.slotTime) > new Date()) return next(errorHandler(400, 'You can complete a session once its start time has passed'));
  a.status = 'completed';
  await a.save();
  await ensureRecord(a.patient, req.auth.id);
  await notify(a.patient, 'patient', 'Session completed', `Your session on ${a.slotDate} is complete. You can now leave feedback.`, '/patient/appointments');
  res.json({ success: true, message: 'Session marked as completed', appointment: a });
});

// PATCH /api/counselor/appointments/:id/cancel  { note }
export const cancel = asyncHandler(async (req, res, next) => {
  const a = await ownAppointment(req, next);
  if (!a) return;
  if (!['pending', 'approved'].includes(a.status)) return next(errorHandler(400, 'This appointment cannot be cancelled'));
  a.status = 'cancelled';
  a.cancelledBy = 'counselor';
  a.decisionNote = String(req.body.note || '').slice(0, 500);
  await a.save();
  await notify(a.patient, 'patient', 'Appointment cancelled', `${req.auth.account.name} cancelled your session on ${a.slotDate} at ${a.slotTime}.`, '/patient/appointments');
  res.json({ success: true, message: 'Appointment cancelled' });
});

// GET /api/counselor/patients  -> patients with records/appointments (sorted by priority)
export const patients = asyncHandler(async (req, res) => {
  const id = oid(req.auth.id);
  const fromAppts = await Appointment.distinct('patient', { counselor: id, status: { $in: ['pending', 'approved', 'completed'] } });
  const assigned = await User.find({ assignedCounselor: id }).distinct('_id');
  const fromRecords = await PatientRecord.find({ counselor: id }).distinct('patient');
  const ids = [...new Set([...fromAppts, ...assigned, ...fromRecords].map(String))];
  const [users, records, lastVisits] = await Promise.all([
    User.find({ _id: { $in: ids } }).select('name image age gender contactNo currentConcerns').lean(),
    PatientRecord.find({ patient: { $in: ids } }).select('patient priority riskLevel').lean(),
    SessionNote.aggregate([{ $match: { counselor: id } }, { $group: { _id: '$patient', last: { $max: '$visitDate' }, visits: { $sum: 1 } } }]),
  ]);
  const recMap = Object.fromEntries(records.map((r) => [String(r.patient), r]));
  const visitMap = Object.fromEntries(lastVisits.map((v) => [String(v._id), v]));
  const list = users.map((u) => ({
    ...u,
    priority: recMap[String(u._id)]?.priority ?? 3,
    riskLevel: recMap[String(u._id)]?.riskLevel ?? 'low',
    lastVisit: visitMap[String(u._id)]?.last || null,
    visits: visitMap[String(u._id)]?.visits || 0,
  })).sort((x, y) => x.priority - y.priority || x.name.localeCompare(y.name));
  res.json({ success: true, patients: list });
});

// GET /api/counselor/patients/:id  -> full record: profile, condition, session notes, appointments, feedback
export const patientDetail = asyncHandler(async (req, res, next) => {
  const pid = req.params.id;
  if (!(await canAccessPatient(req.auth.id, pid))) return next(errorHandler(403, 'You do not have access to this patient'));
  const [patient, record, notes, appts, feedback] = await Promise.all([
    User.findById(pid).select('-password -twoFactorEnabled').lean(),
    PatientRecord.findOne({ patient: pid }).populate('counselor', 'name').lean(),
    SessionNote.find({ patient: pid }).populate('counselor', 'name').sort({ visitDate: -1 }).lean(),
    Appointment.find({ patient: pid, counselor: req.auth.id }).sort({ slotDate: -1 }).lean(),
    Feedback.find({ patient: pid, type: 'patient' }).populate('counselor', 'name').sort({ createdAt: -1 }).lean(),
  ]);
  if (!patient) return next(errorHandler(404, 'Patient not found'));
  res.json({
    success: true,
    patient,
    record: record ? { ...record, medicalHistory: decrypt(record.medicalHistory), currentCondition: decrypt(record.currentCondition) } : null,
    notes: notes.map(decryptNote),
    appointments: appts,
    feedback,
  });
});

// PUT /api/counselor/patients/:id/record  { priority, riskLevel, medicalHistory, currentCondition }
export const updateRecord = asyncHandler(async (req, res, next) => {
  const pid = req.params.id;
  if (!(await canAccessPatient(req.auth.id, pid))) return next(errorHandler(403, 'You do not have access to this patient'));
  const rec = await ensureRecord(pid, req.auth.id);
  const { priority, riskLevel, medicalHistory, currentCondition } = req.body;
  if (priority !== undefined) rec.priority = Math.min(5, Math.max(1, Number(priority) || 3));
  if (riskLevel && ['low', 'moderate', 'high'].includes(riskLevel)) rec.riskLevel = riskLevel;
  if (medicalHistory !== undefined) rec.medicalHistory = encrypt(medicalHistory);
  if (currentCondition !== undefined) rec.currentCondition = encrypt(currentCondition);
  await rec.save();
  res.json({ success: true, message: 'Patient record updated' });
});

// POST /api/counselor/patients/:id/notes  { appointmentId, visitDate, moodScore, condition, notes, recommendations, sharedWithPatient }
export const addNote = asyncHandler(async (req, res, next) => {
  const pid = req.params.id;
  if (!(await canAccessPatient(req.auth.id, pid))) return next(errorHandler(403, 'You do not have access to this patient'));
  const b = req.body;
  if (!b.notes && !b.condition) return next(errorHandler(400, 'Write at least the session notes or the condition update'));
  const rec = await ensureRecord(pid, req.auth.id);
  let appointment = null;
  if (b.appointmentId && mongoose.isValidObjectId(b.appointmentId)) {
    const a = await Appointment.findOne({ _id: b.appointmentId, counselor: req.auth.id, patient: pid });
    if (a) appointment = a._id;
  }
  const note = await SessionNote.create({
    record: rec._id, patient: pid, counselor: req.auth.id, appointment,
    visitDate: b.visitDate ? new Date(b.visitDate) : new Date(),
    moodScore: Math.min(10, Math.max(1, Number(b.moodScore) || 5)),
    condition: encrypt(b.condition || ''), notes: encrypt(b.notes || ''),
    recommendations: encrypt(b.recommendations || ''), sharedWithPatient: Boolean(b.sharedWithPatient),
  });
  if (b.condition) { rec.currentCondition = encrypt(b.condition); await rec.save(); }
  if (note.sharedWithPatient && b.recommendations) {
    await notify(pid, 'patient', 'New recommendations', `${req.auth.account.name} shared recommendations from your session.`, '/patient/records');
  }
  res.status(201).json({ success: true, message: 'Session note saved', note: decryptNote(note.toObject()) });
});

// PUT /api/counselor/notes/:noteId  (EditSessionNote)
export const editNote = asyncHandler(async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.noteId)) return next(errorHandler(404, 'Note not found'));
  const note = await SessionNote.findOne({ _id: req.params.noteId, counselor: req.auth.id });
  if (!note) return next(errorHandler(404, 'Note not found (you can only edit your own notes)'));
  const b = req.body;
  if (b.condition !== undefined) note.condition = encrypt(b.condition);
  if (b.notes !== undefined) note.notes = encrypt(b.notes);
  if (b.recommendations !== undefined) note.recommendations = encrypt(b.recommendations);
  if (b.moodScore !== undefined) note.moodScore = Math.min(10, Math.max(1, Number(b.moodScore) || 5));
  if (b.sharedWithPatient !== undefined) note.sharedWithPatient = Boolean(b.sharedWithPatient);
  if (b.visitDate) note.visitDate = new Date(b.visitDate);
  await note.save();
  res.json({ success: true, message: 'Session note updated', note: decryptNote(note.toObject()) });
});

// POST /api/counselor/patients/:id/feedback  { comments }  (counselor feedback about a patient)
export const feedbackAboutPatient = asyncHandler(async (req, res, next) => {
  const pid = req.params.id;
  if (!(await canAccessPatient(req.auth.id, pid))) return next(errorHandler(403, 'You do not have access to this patient'));
  const comments = String(req.body.comments || '').trim();
  if (!comments) return next(errorHandler(400, 'Feedback cannot be empty'));
  const fb = await Feedback.create({ type: 'patient', patient: pid, counselor: req.auth.id, comments: comments.slice(0, 2000) });
  res.status(201).json({ success: true, message: 'Feedback saved', feedback: fb });
});

// GET /api/counselor/feedback  -> reviews this counselor received
export const myFeedback = asyncHandler(async (req, res) => {
  const list = await Feedback.find({ counselor: req.auth.id, type: 'session' })
    .populate('patient', 'name').populate('appointment', 'slotDate').sort({ createdAt: -1 }).lean();
  res.json({ success: true, feedback: list });
});
