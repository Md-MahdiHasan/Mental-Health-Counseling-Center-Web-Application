import express from 'express';
import { getAccount, updateAccount, changePassword, setTwoFactor, deleteAccount } from '../controllers/account.controller.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();
router.use(protect());
router.get('/', getAccount);
router.put('/', upload.single('image'), updateAccount);
router.put('/password', changePassword);
router.put('/2fa', setTwoFactor);
router.delete('/', deleteAccount);
export default router;
