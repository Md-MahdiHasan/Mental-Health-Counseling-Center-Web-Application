import cron from 'node-cron';
import Appointment from '../models/appointment.model.js';
import Otp from '../models/otp.model.js';

// NFR-07: remove unnecessary data every 30 days, and expire stale requests daily.
export async function expireStaleRequests() {
  const today = new Date().toISOString().slice(0, 10);
  const stale = await Appointment.find({ status: 'pending', slotDate: { $lt: today } });
  for (const a of stale) {
    a.status = 'rejected';
    a.decisionNote = 'Automatically closed: the requested date passed without a decision.';
    await a.save();
  }
  return stale.length;
}

export async function cleanupOldData() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const r = await Appointment.deleteMany({ status: { $in: ['cancelled', 'rejected'] }, updatedAt: { $lt: cutoff }, isPaid: false });
  await Otp.deleteMany({ expiresAt: { $lt: new Date() } });
  return r.deletedCount;
}

export function startJobs() {
  cron.schedule('5 0 * * *', async () => {
    const n = await expireStaleRequests().catch(() => 0);
    if (n) console.log(`[jobs] closed ${n} stale appointment request(s)`);
  });
  // 1st of every month (~30 days)
  cron.schedule('30 0 1 * *', async () => {
    const n = await cleanupOldData().catch(() => 0);
    console.log(`[jobs] monthly cleanup removed ${n} old cancelled/rejected request(s)`);
  });
}
