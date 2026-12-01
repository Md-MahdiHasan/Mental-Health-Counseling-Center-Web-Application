import express from 'express';
import * as c from '../controllers/patient.controller.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect('patient'));
router.get('/dashboard', c.patientDashboard);
router.post('/appointments', c.requestAppointment);
router.get('/appointments', c.myAppointments);
router.patch('/appointments/:id/cancel', c.cancelAppointment);
router.post('/appointments/:id/pay', c.payAppointment);
router.post('/appointments/:id/feedback', c.giveFeedback);
router.get('/payments', c.myPayments);
router.get('/record', c.myRecord);
export default router;
