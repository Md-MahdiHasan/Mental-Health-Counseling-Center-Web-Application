import mongoose from 'mongoose';
import Counselor from '../models/counselor.model.js';
import Appointment from '../models/appointment.model.js';
import Feedback from '../models/feedback.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { generateSlots, isValidDateStr } from '../utils/slots.js';

const PUBLIC_FIELDS = '-password -email -emergencyNo -address -twoFactorEnabled -maritalStatus';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function ratingsFor(ids) {
  const rows = await Feedback.aggregate([
    { $match: { type: 'session', counselor: { $in: ids } } },
    { $group: { _id: '$counselor', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), { rating: Math.round(r.avg * 10) / 10, reviews: r.count }]));
}

// GET /api/counselors?search=&specialization=&gender=&available=true&maxFee=
// "Browse counselor profiles" + "search and filter system" (report 4.1 / 5.1)
export const listCounselors = asyncHandler(async (req, res) => {
  const { search, specialization, gender, available, maxFee } = req.query;
  const q = { status: 'approved', isActive: true };
  if (search) {
    const r = new RegExp(escapeRegex(String(search)), 'i');
    q.$or = [{ name: r }, { specialization: r }, { about: r }];
  }
  if (specialization) q.specialization = specialization;
  if (gender) q.gender = gender;
  if (available === 'true') q.available = true;
  if (maxFee) q.feesPerConsultation = { $lte: Number(maxFee) };
  const counselors = await Counselor.find(q).select(PUBLIC_FIELDS).sort({ available: -1, name: 1 }).lean();
  const ratings = await ratingsFor(counselors.map((c) => c._id));
  res.json({
    success: true,
    counselors: counselors.map((c) => ({ ...c, ...(ratings[String(c._id)] || { rating: null, reviews: 0 }) })),
  });
});

// GET /api/counselors/specializations
export const listSpecializations = asyncHandler(async (req, res) => {
  const specs = await Counselor.distinct('specialization', { status: 'approved', isActive: true });
  res.json({ success: true, specializations: specs.sort() });
});

// GET /api/counselors/:id
export const getCounselor = asyncHandler(async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return next(errorHandler(404, 'Counselor not found'));
  const c = await Counselor.findOne({ _id: req.params.id, status: 'approved', isActive: true }).select(PUBLIC_FIELDS).lean();
  if (!c) return next(errorHandler(404, 'Counselor not found'));
  const ratings = await ratingsFor([c._id]);
  const reviews = await Feedback.find({ type: 'session', counselor: c._id })
    .sort({ createdAt: -1 }).limit(10).populate('patient', 'name').lean();
  res.json({
    success: true,
    counselor: { ...c, ...(ratings[String(c._id)] || { rating: null, reviews: 0 }) },
    // Show only first names to protect patient privacy
    reviews: reviews.map((r) => ({
      _id: r._id, rating: r.rating, comments: r.comments, createdAt: r.createdAt,
      by: r.patient?.name ? r.patient.name.split(' ')[0] : 'Patient',
    })),
  });
});

// GET /api/counselors/:id/slots?date=YYYY-MM-DD  -> free slots (ScheduleList.showAvailableSlots)
export const getSlots = asyncHandler(async (req, res, next) => {
  const { date } = req.query;
  if (!isValidDateStr(date)) return next(errorHandler(400, 'date must be YYYY-MM-DD'));
  if (!mongoose.isValidObjectId(req.params.id)) return next(errorHandler(404, 'Counselor not found'));
  const c = await Counselor.findById(req.params.id);
  if (!c || c.status !== 'approved') return next(errorHandler(404, 'Counselor not found'));
  if (!c.available) return res.json({ success: true, available: false, slots: [] });
  const all = generateSlots(c, date);
  const taken = await Appointment.find({ counselor: c._id, slotDate: date, active: true }).select('slotTime').lean();
  const takenSet = new Set(taken.map((t) => t.slotTime));
  res.json({ success: true, available: true, slots: all.map((time) => ({ time, booked: takenSet.has(time) })) });
});
