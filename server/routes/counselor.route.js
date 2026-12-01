import express from 'express';
import * as c from '../controllers/counselor.controller.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect('counselor'));
router.get('/dashboard', c.dashboard);
router.get('/appointments', c.appointments);
router.patch('/appointments/:id/decision', c.decide);
router.patch('/appointments/:id/complete', c.complete);
router.patch('/appointments/:id/cancel', c.cancel);
router.get('/patients', c.patients);
router.get('/patients/:id', c.patientDetail);
router.put('/patients/:id/record', c.updateRecord);
router.post('/patients/:id/notes', c.addNote);
router.put('/notes/:noteId', c.editNote);
router.post('/patients/:id/feedback', c.feedbackAboutPatient);
router.get('/feedback', c.myFeedback);
export default router;
