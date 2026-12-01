import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import Counselor from '../models/counselor.model.js';
import Admin from '../models/admin.model.js';
import Otp from '../models/otp.model.js';
import { errorHandler, asyncHandler } from '../utils/error.js';
import { findAccountByEmail, emailOrUsernameTaken, sanitize, ROLE_MODELS } from '../utils/accounts.js';
import { signToken, setAuthCookie, JWT_SECRET } from '../middleware/auth.js';
import { randomCode } from '../utils/crypto.js';
import { sendMail, mailConfigured } from '../utils/mailer.js';
import { saveImage } from '../middleware/upload.js';
import { notify } from '../utils/notify.js';

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const devMode = () => process.env.NODE_ENV !== 'production' && !mailConfigured();

function validateBasics({ username, email, password, name }) {
  if (!username || !email || !password || !name) return 'Name, username, email and password are required';
  if (!EMAIL_RULE.test(email)) return 'Please enter a valid email address';
  if (!PASSWORD_RULE.test(password)) return 'Password must be at least 8 characters and include a letter and a number';
  return null;
}

async function issueOtp(accountId, role, purpose, email) {
  await Otp.deleteMany({ accountId, purpose });
  const code = randomCode(6);
  await Otp.create({
    accountId,
    role,
    purpose,
    codeHash: bcryptjs.hashSync(code, 8),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  const subject = purpose === 'reset' ? 'Your password reset code' : 'Your sign-in verification code';
  await sendMail({ to: email, subject, text: `Your Serenade Space code is ${code}. It expires in 10 minutes.` });
  return code;
}

async function checkOtp(accountId, purpose, code) {
  const otp = await Otp.findOne({ accountId, purpose });
  if (!otp || otp.expiresAt < new Date()) return 'The code has expired. Please request a new one.';
  if (otp.attempts >= 5) return 'Too many wrong attempts. Please request a new code.';
  if (!bcryptjs.compareSync(String(code || ''), otp.codeHash)) {
    otp.attempts += 1;
    await otp.save();
    return 'The code is incorrect.';
  }
  await otp.deleteOne();
  return null;
}

// POST /api/auth/signup  (patient registration — the multi-part form from the original SignUp page)
export const signup = asyncHandler(async (req, res, next) => {
  const b = req.body;
  const err = validateBasics(b);
  if (err) return next(errorHandler(400, err));
  if (!b.age || !b.gender || !b.contactNo) return next(errorHandler(400, 'Age, gender and contact number are required'));
  if (await emailOrUsernameTaken(b.email, b.username)) return next(errorHandler(409, 'Email or username is already in use'));

  const fields = [
    'username', 'email', 'name', 'age', 'gender', 'occupation', 'maritalStatus', 'contactNo', 'emergencyNo',
    'address', 'educationMedium', 'upbringingPlace', 'extracurriculars', 'currentConcerns',
    'receivedMentalHealthServices', 'takingPsychiatricMedication', 'selfCare', 'relationship',
    'socialActivity', 'professional', 'groupActivity',
  ];
  const data = {};
  fields.forEach((f) => b[f] !== undefined && (data[f] = b[f]));
  data.password = bcryptjs.hashSync(b.password, 10);
  const user = await User.create(data);

  const admins = await Admin.find().select('_id');
  await Promise.all(admins.map((a) => notify(a._id, 'admin', 'New patient registered', `${user.name} created an account.`, '/admin/patients')));
  res.status(201).json({ success: true, message: 'Account created successfully. You can sign in now.' });
});

// POST /api/auth/counselor-apply  (counselor self sign-up; admin must approve — "manageCounselorSignUp")
export const counselorApply = asyncHandler(async (req, res, next) => {
  const b = req.body;
  const err = validateBasics(b);
  if (err) return next(errorHandler(400, err));
  for (const f of ['age', 'gender', 'specialization', 'experience', 'feesPerConsultation', 'contactNo']) {
    if (!b[f]) return next(errorHandler(400, `${f} is required`));
  }
  if (await emailOrUsernameTaken(b.email, b.username)) return next(errorHandler(409, 'Email or username is already in use'));
  const image = (await saveImage(req.file)) || '';
  const c = await Counselor.create({
    username: b.username, email: b.email, password: bcryptjs.hashSync(b.password, 10), name: b.name, image,
    age: b.age, gender: b.gender, specialization: b.specialization, degree: b.degree, about: b.about,
    experience: b.experience, feesPerConsultation: b.feesPerConsultation, contactNo: b.contactNo,
    emergencyNo: b.emergencyNo, address: b.address, maritalStatus: b.maritalStatus, status: 'pending',
  });
  const admins = await Admin.find().select('_id');
  await Promise.all(admins.map((a) => notify(a._id, 'admin', 'Counselor application', `${c.name} applied to join as a counselor.`, '/admin/counselors')));
  res.status(201).json({ success: true, message: 'Application submitted. An administrator will review it shortly.' });
});

// POST /api/auth/signin  — one sign-in for all three roles
export const signin = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) return next(errorHandler(400, 'Email and password are required'));
  const found = await findAccountByEmail(email);
  if (!found || !bcryptjs.compareSync(password, found.doc.password)) {
    return next(errorHandler(401, 'Wrong email or password'));
  }
  const { doc, role } = found;
  if (doc.isActive === false) return next(errorHandler(403, 'This account has been deactivated. Please contact the center.'));
  if (role === 'counselor' && doc.status !== 'approved') {
    return next(errorHandler(403, doc.status === 'pending'
      ? 'Your counselor account is waiting for administrator approval.'
      : 'Your counselor application was not approved.'));
  }

  if (doc.twoFactorEnabled) {
    const code = await issueOtp(doc._id, role, '2fa', doc.email);
    const tempToken = jwt.sign({ id: String(doc._id), role, purpose: '2fa' }, JWT_SECRET(), { expiresIn: '10m' });
    return res.json({
      success: true,
      twoFactorRequired: true,
      tempToken,
      message: 'We sent a 6-digit code to your email.',
      ...(devMode() ? { devCode: code } : {}),
    });
  }

  setAuthCookie(res, signToken(doc._id, role));
  res.json({ success: true, user: sanitize(doc, role) });
});

// POST /api/auth/verify-2fa
export const verify2fa = asyncHandler(async (req, res, next) => {
  const { tempToken, code } = req.body;
  let payload;
  try {
    payload = jwt.verify(tempToken, JWT_SECRET());
  } catch {
    return next(errorHandler(401, 'Verification expired. Please sign in again.'));
  }
  if (payload.purpose !== '2fa') return next(errorHandler(400, 'Invalid verification request'));
  const err = await checkOtp(payload.id, '2fa', code);
  if (err) return next(errorHandler(400, err));
  const doc = await ROLE_MODELS[payload.role].findById(payload.id);
  if (!doc) return next(errorHandler(404, 'Account not found'));
  setAuthCookie(res, signToken(doc._id, payload.role));
  res.json({ success: true, user: sanitize(doc, payload.role) });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const found = await findAccountByEmail(req.body.email);
  let devCode;
  if (found) devCode = await issueOtp(found.doc._id, found.role, 'reset', found.doc.email);
  res.json({
    success: true,
    message: 'If an account exists for that email, a reset code has been sent.',
    ...(devMode() && devCode ? { devCode } : {}),
  });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { email, code, newPassword } = req.body;
  if (!PASSWORD_RULE.test(newPassword || '')) {
    return next(errorHandler(400, 'Password must be at least 8 characters and include a letter and a number'));
  }
  const found = await findAccountByEmail(email);
  if (!found) return next(errorHandler(400, 'The code is incorrect.'));
  const err = await checkOtp(found.doc._id, 'reset', code);
  if (err) return next(errorHandler(400, err));
  found.doc.password = bcryptjs.hashSync(newPassword, 10);
  await found.doc.save();
  res.json({ success: true, message: 'Password updated. You can sign in with your new password.' });
});

export const signout = (req, res) => {
  res.clearCookie('access_token').json({ success: true, message: 'Signed out' });
};

// GET /api/auth/me
export const me = (req, res) => {
  res.json({ success: true, user: sanitize(req.auth.account, req.auth.role) });
};

export { PASSWORD_RULE };
