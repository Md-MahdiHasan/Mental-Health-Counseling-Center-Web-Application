export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};
const toHHMM = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

export const isValidDateStr = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());

// All slots a counselor offers on a given date, based on working days, hours and slot length.
export function generateSlots(counselor, dateStr) {
  if (!isValidDateStr(dateStr)) return [];
  const date = new Date(`${dateStr}T00:00:00`);
  const dayName = DAY_NAMES[date.getDay()];
  if (!(counselor.workingDays || []).includes(dayName)) return [];
  const start = toMinutes(counselor.timings?.start || '10:00');
  const end = toMinutes(counselor.timings?.end || '17:00');
  const step = Math.max(15, Number(counselor.slotDuration) || 60);
  const slots = [];
  for (let t = start; t + step <= end; t += step) slots.push(toHHMM(t));

  // Remove slots that are already in the past
  const now = new Date();
  return slots.filter((s) => new Date(`${dateStr}T${s}:00`) > now);
}

export const slotDateTime = (slotDate, slotTime) => new Date(`${slotDate}T${slotTime}:00`);
