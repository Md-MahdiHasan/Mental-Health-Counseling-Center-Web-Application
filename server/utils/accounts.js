import User from '../models/user.model.js';
import Counselor from '../models/counselor.model.js';
import Admin from '../models/admin.model.js';

export const ROLE_MODELS = { patient: User, counselor: Counselor, admin: Admin };
export const ROLE_NUMBERS = { admin: 1, counselor: 2, patient: 3 };

// Look up an account by email across the three collections (same order as the original signin).
export async function findAccountByEmail(email) {
  const e = String(email || '').toLowerCase().trim();
  for (const role of ['patient', 'counselor', 'admin']) {
    const doc = await ROLE_MODELS[role].findOne({ email: e });
    if (doc) return { doc, role };
  }
  return null;
}

export async function emailOrUsernameTaken(email, username, exceptId) {
  for (const Model of Object.values(ROLE_MODELS)) {
    const q = { $or: [{ email: String(email).toLowerCase().trim() }, { username: String(username).trim() }] };
    if (exceptId) q._id = { $ne: exceptId };
    const found = await Model.findOne(q).select('_id');
    if (found) return true;
  }
  return false;
}

export function sanitize(doc, role) {
  if (!doc) return doc;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.password;
  delete obj.__v;
  if (role) obj.roleName = role;
  return obj;
}
