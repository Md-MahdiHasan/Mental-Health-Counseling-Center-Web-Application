import express from 'express';
import { list, markRead, markAll } from '../controllers/notification.controller.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect());
router.get('/', list);
router.patch('/read-all', markAll);
router.patch('/:id/read', markRead);
export default router;
