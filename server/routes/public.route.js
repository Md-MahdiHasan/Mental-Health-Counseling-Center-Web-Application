import express from 'express';
import { listCounselors, listSpecializations, getCounselor, getSlots } from '../controllers/public.controller.js';

const router = express.Router();
router.get('/', listCounselors);
router.get('/specializations', listSpecializations);
router.get('/:id', getCounselor);
router.get('/:id/slots', getSlots);
export default router;
