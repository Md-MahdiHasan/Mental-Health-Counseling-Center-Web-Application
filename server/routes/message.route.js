import express from 'express';
import { contacts, thread, send } from '../controllers/message.controller.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect('patient', 'counselor'));
router.get('/contacts', contacts);
router.get('/:otherId', thread);
router.post('/:otherId', send);
export default router;
