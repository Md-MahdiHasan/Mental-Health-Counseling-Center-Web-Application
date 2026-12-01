import Notification from '../models/notification.model.js';

// System workflow: "Send Notifications" (report section 5.1).
export async function notify(recipientId, recipientRole, title, message, link = '') {
  try {
    await Notification.create({ recipient: recipientId, recipientRole, title, message, link });
  } catch (e) {
    console.error('notify failed:', e.message);
  }
}
