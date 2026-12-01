import express from 'express';
import * as c from '../controllers/admin.controller.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();
router.use(protect('admin'));
router.get('/stats', c.stats);

router.get('/patients', c.listPatients);
router.get('/patients/:id', c.getPatient);
router.patch('/patients/:id/assign', c.assignCounselor);
router.patch('/patients/:id/active', c.setPatientActive);
router.delete('/patients/:id', c.deletePatient);

router.get('/counselors', c.listCounselors);
router.post('/counselors', upload.single('image'), c.createCounselor);
router.patch('/counselors/:id/status', c.setCounselorStatus);
router.patch('/counselors/:id/availability', c.toggleCounselorAvailability);
router.patch('/counselors/:id/active', c.setCounselorActive);
router.delete('/counselors/:id', c.deleteCounselor);

router.get('/appointments', c.listAppointments);
router.patch('/appointments/:id/decision', c.decideAppointment);
router.patch('/appointments/:id/reassign', c.reassignAppointment);
router.patch('/appointments/:id/cancel', c.cancelAppointment);

router.get('/payments', c.listPayments);
router.patch('/payments/:id', c.updatePayment);

router.get('/feedback', c.listFeedback);
router.get('/admins', c.listAdmins);
router.post('/admins', c.createAdmin);
router.get('/export/:type', c.exportCsv);
export default router;
