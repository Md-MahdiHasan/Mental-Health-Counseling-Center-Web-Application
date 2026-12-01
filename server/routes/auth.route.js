import express from 'express';
import { signup, counselorApply, signin, verify2fa, forgotPassword, resetPassword, signout, me } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = express.Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/signup', limiter, signup);
router.post('/counselor-apply', limiter, upload.single('image'), counselorApply);
router.post('/signin', limiter, signin);
router.post('/verify-2fa', limiter, verify2fa);
router.post('/forgot-password', limiter, forgotPassword);
router.post('/reset-password', limiter, resetPassword);
router.post('/signout', signout);
router.get('/me', protect(), me);

export default router;
