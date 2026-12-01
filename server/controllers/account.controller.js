import bcryptjs from 'bcryptjs';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { sanitize, emailOrUsernameTaken, ROLE_MODELS } from '../utils/accounts.js';
import { saveImage } from '../middleware/upload.js';
import { PASSWORD_RULE } from './auth.controller.js';
import Appointment from '../models/appointment.model.js';
import Message from '../models/message.model.js';
import Notification from '../models/notification.model.js';
import Feedback from '../models/feedback.model.js';
import Payment from '../models/payment.model.js';
import PatientRecord from '../models/patientRecord.model.js';
import SessionNote from '../models/sessionNote.model.js';

// Fields each role may edit on their own profile.
const EDITABLE = {
  patient: ['name', 'username', 'email', 'age', 'gender', 'occupation', 'maritalStatus', 'contactNo', 'emergencyNo',
    'address', 'educationMedium', 'upbringingPlace', 'extracurriculars', 'currentConcerns',
    'receivedMentalHealthServices', 'takingPsychiatricMedication', 'selfCare', 'relationship', 'socialActivity',
    'professional', 'groupActivity'],
  counselor: ['name', 'username', 'email', 'age', 'gender', 'specialization', 'degree', 'about', 'maritalStatus',
    'experience', 'feesPerConsultation', 'contactNo', 'emergencyNo', 'address', 'available', 'slotDuration'],
  admin: ['name', 'username', 'email', 'dob', 'contactNo', 'qualifications', 'degree', 'emergencyNo', 'address'],
};

const parseMaybeJSON = (v) => {
  if (typeof v !== 'string') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^\s*[[{]/.test(v)) { try { return JSON.parse(v); } catch { return v; } }
  return v;
};

// GET /api/account
export const getAccount = (req, res) => res.json({ success: true, user: sanitize(req.auth.account, req.auth.role) });

// PUT /api/account  (multipart/form-data so a profile image can be uploaded)
export const updateAccount = asyncHandler(async (req, res, next) => {
  const { role, id } = req.auth;
  const Model = ROLE_MODELS[role];
  const update = {};
  for (const f of EDITABLE[role]) if (req.body[f] !== undefined) update[f] = parseMaybeJSON(req.body[f]);
  if (role === 'counselor') {
    if (req.body.timings) update.timings = parseMaybeJSON(req.body.timings);
    if (req.body.workingDays) update.workingDays = parseMaybeJSON(req.body.workingDays);
  }
  if ((update.email || update.username) &&
      (await emailOrUsernameTaken(update.email || '__none__', update.username || '__none__', id))) {
    return next(errorHandler(409, 'Email or username is already in use'));
  }
  const image = await saveImage(req.file);
  if (image) update.image = image;
  const doc = await Model.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });
  res.json({ success: true, message: 'Profile updated', user: sanitize(doc, role) });
});

// PUT /api/account/password
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const doc = await ROLE_MODELS[req.auth.role].findById(req.auth.id);
  if (!bcryptjs.compareSync(currentPassword || '', doc.password)) return next(errorHandler(400, 'Current password is incorrect'));
  if (!PASSWORD_RULE.test(newPassword || '')) {
    return next(errorHandler(400, 'Password must be at least 8 characters and include a letter and a number'));
  }
  doc.password = bcryptjs.hashSync(newPassword, 10);
  await doc.save();
  res.json({ success: true, message: 'Password changed' });
});

// PUT /api/account/2fa  { enabled: true|false }
export const setTwoFactor = asyncHandler(async (req, res) => {
  const doc = await ROLE_MODELS[req.auth.role].findByIdAndUpdate(
    req.auth.id, { twoFactorEnabled: Boolean(req.body.enabled) }, { new: true }
  );
  res.json({ success: true, message: `Two-factor authentication ${doc.twoFactorEnabled ? 'enabled' : 'disabled'}`, user: sanitize(doc, req.auth.role) });
});

// DELETE /api/account  (patients can delete their own account and data)
export const deleteAccount = asyncHandler(async (req, res, next) => {
  if (req.auth.role !== 'patient') return next(errorHandler(403, 'Only patients can delete their own account. Contact an administrator.'));
  await deletePatientData(req.auth.id);
  res.clearCookie('access_token').json({ success: true, message: 'Account deleted' });
});

export async function deletePatientData(patientId) {
  const User = ROLE_MODELS.patient;
  await Promise.all([
    Appointment.deleteMany({ patient: patientId }),
    Message.deleteMany({ patient: patientId }),
    Notification.deleteMany({ recipient: patientId }),
    Feedback.deleteMany({ patient: patientId }),
    Payment.deleteMany({ patient: patientId }),
    PatientRecord.deleteMany({ patient: patientId }),
    SessionNote.deleteMany({ patient: patientId }),
  ]);
  await User.findByIdAndDelete(patientId);
}
