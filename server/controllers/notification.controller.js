import mongoose from 'mongoose';
import Notification from '../models/notification.model.js';
import { asyncHandler } from '../utils/error.js';

export const list = asyncHandler(async (req, res) => {
  const items = await Notification.find({ recipient: req.auth.id }).sort({ createdAt: -1 }).limit(50).lean();
  const unread = await Notification.countDocuments({ recipient: req.auth.id, read: false });
  res.json({ success: true, notifications: items, unread });
});

export const markRead = asyncHandler(async (req, res) => {
  if (mongoose.isValidObjectId(req.params.id)) {
    await Notification.updateOne({ _id: req.params.id, recipient: req.auth.id }, { read: true });
  }
  res.json({ success: true });
});

export const markAll = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.auth.id, read: false }, { read: true });
  res.json({ success: true });
});
