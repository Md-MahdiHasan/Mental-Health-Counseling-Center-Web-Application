import mongoose from 'mongoose';
import Message from '../models/message.model.js';
import Appointment from '../models/appointment.model.js';
import User from '../models/user.model.js';
import Counselor from '../models/counselor.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { notify } from '../utils/notify.js';

// Patients can message counselors they have (or had) an approved/completed appointment with or are assigned to.
async function allowedPair(role, myId, otherId) {
  if (!mongoose.isValidObjectId(otherId)) return null;
  const patient = role === 'patient' ? myId : otherId;
  const counselor = role === 'counselor' ? myId : otherId;
  const [appt, assigned] = await Promise.all([
    Appointment.exists({ patient, counselor, status: { $in: ['approved', 'completed'] } }),
    User.exists({ _id: patient, assignedCounselor: counselor }),
  ]);
  return appt || assigned ? { patient, counselor } : null;
}

// GET /api/messages/contacts
export const contacts = asyncHandler(async (req, res) => {
  const { role, id } = req.auth;
  const me = new mongoose.Types.ObjectId(id);
  let people;
  if (role === 'patient') {
    const ids = await Appointment.distinct('counselor', { patient: me, status: { $in: ['approved', 'completed'] } });
    const assigned = req.auth.account.assignedCounselor;
    if (assigned) ids.push(assigned);
    people = await Counselor.find({ _id: { $in: ids } }).select('name image specialization').lean();
  } else {
    const ids = await Appointment.distinct('patient', { counselor: me, status: { $in: ['approved', 'completed'] } });
    const assigned = await User.find({ assignedCounselor: me }).distinct('_id');
    people = await User.find({ _id: { $in: [...ids, ...assigned] } }).select('name image').lean();
  }
  const myField = role === 'patient' ? 'patient' : 'counselor';
  const otherField = role === 'patient' ? 'counselor' : 'patient';
  const summary = await Message.aggregate([
    { $match: { [myField]: me } },
    { $sort: { createdAt: -1 } },
    { $group: {
      _id: `$${otherField}`,
      last: { $first: '$text' },
      at: { $first: '$createdAt' },
      unread: { $sum: { $cond: [{ $and: [{ $eq: ['$read', false] }, { $ne: ['$senderRole', role] }] }, 1, 0] } },
    } },
  ]);
  const map = Object.fromEntries(summary.map((s) => [String(s._id), s]));
  const list = people.map((p) => ({ ...p, last: map[String(p._id)]?.last || '', at: map[String(p._id)]?.at || null, unread: map[String(p._id)]?.unread || 0 }))
    .sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  res.json({ success: true, contacts: list });
});

// GET /api/messages/:otherId
export const thread = asyncHandler(async (req, res, next) => {
  const pair = await allowedPair(req.auth.role, req.auth.id, req.params.otherId);
  if (!pair) return next(errorHandler(403, 'You can only message counselors/patients you have an appointment with'));
  const messages = await Message.find(pair).sort({ createdAt: 1 }).limit(500).lean();
  await Message.updateMany({ ...pair, senderRole: { $ne: req.auth.role }, read: false }, { read: true });
  res.json({ success: true, messages });
});

// POST /api/messages/:otherId  { text }
export const send = asyncHandler(async (req, res, next) => {
  const pair = await allowedPair(req.auth.role, req.auth.id, req.params.otherId);
  if (!pair) return next(errorHandler(403, 'You can only message counselors/patients you have an appointment with'));
  const text = String(req.body.text || '').trim();
  if (!text) return next(errorHandler(400, 'Message cannot be empty'));
  const msg = await Message.create({ ...pair, senderRole: req.auth.role, text: text.slice(0, 4000) });
  const recipientRole = req.auth.role === 'patient' ? 'counselor' : 'patient';
  await notify(req.params.otherId, recipientRole, 'New message', `${req.auth.account.name}: ${text.slice(0, 80)}`, `/${recipientRole}/messages?with=${req.auth.id}`);
  res.status(201).json({ success: true, message: msg });
});
