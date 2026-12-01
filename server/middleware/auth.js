import jwt from 'jsonwebtoken';
import { errorHandler } from '../utils/error.js';
import { ROLE_MODELS } from '../utils/accounts.js';

export const JWT_SECRET = () => process.env.JWT_SECRET || 'serenade-space-dev-secret';

export function signToken(id, role, expiresIn = '1d') {
  return jwt.sign({ id: String(id), role }, JWT_SECRET(), { expiresIn });
}

export function setAuthCookie(res, token) {
  res.cookie('access_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

// Role-based access control. Usage: protect('admin'), protect('patient', 'counselor'), protect() = any role.
export const protect = (...roles) => async (req, res, next) => {
  try {
    const token = req.cookies?.access_token || req.headers.authorization?.split(' ')[1];
    if (!token) return next(errorHandler(401, 'You are not authenticated. Please sign in.'));
    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET());
    } catch {
      return next(errorHandler(401, 'Your session has expired. Please sign in again.'));
    }
    if (payload.purpose) return next(errorHandler(401, 'Two-factor verification is not complete.'));
    if (roles.length && !roles.includes(payload.role)) {
      return next(errorHandler(403, 'You do not have permission to do this.'));
    }
    const Model = ROLE_MODELS[payload.role];
    const account = Model && (await Model.findById(payload.id).select('-password'));
    if (!account) return next(errorHandler(401, 'Account no longer exists.'));
    if (account.isActive === false) return next(errorHandler(403, 'This account has been deactivated by an administrator.'));
    req.auth = { id: String(account._id), role: payload.role, account };
    next();
  } catch (err) {
    next(err);
  }
};
