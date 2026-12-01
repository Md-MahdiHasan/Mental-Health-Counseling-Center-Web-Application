// Seeds demo data: 1 admin, 4 counselors, 3 patients, appointments, notes, payments and feedback.
// Usage: npm run seed            (adds demo data; refuses if data already exists)
//        npm run seed -- --reset (DELETES all collections first)
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/user.model.js';
import Counselor from './models/counselor.model.js';
import Admin from './models/admin.model.js';
import Appointment from './models/appointment.model.js';
import PatientRecord from './models/patientRecord.model.js';
import SessionNote from './models/sessionNote.model.js';
import Payment from './models/payment.model.js';
import Feedback from './models/feedback.model.js';
import Message from './models/message.model.js';
import Notification from './models/notification.model.js';
import Otp from './models/otp.model.js';
import { encrypt } from './utils/crypto.js';
import { DAY_NAMES } from './utils/slots.js';

dotenv.config();
await connectDB();

const reset = process.argv.includes('--reset');
if (reset) {
  for (const M of [User, Counselor, Admin, Appointment, PatientRecord, SessionNote, Payment, Feedback, Message, Notification, Otp]) await M.deleteMany({});
  console.log('All collections cleared.');
} else if (await Admin.countDocuments()) {
  console.log('Data already exists. Run "npm run seed -- --reset" to wipe and re-seed.');
  process.exit(0);
}
await Promise.all([User, Counselor, Admin, Appointment].map((M) => M.syncIndexes()));

const hash = (p) => bcryptjs.hashSync(p, 10);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// nth working day (Sun-Thu) from today; negative = past
function workDay(offset) {
  const d = new Date();
  const step = offset >= 0 ? 1 : -1;
  let n = Math.abs(offset);
  while (n > 0) {
    d.setDate(d.getDate() + step);
    if (['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(DAY_NAMES[d.getDay()])) n -= 1;
  }
  return ymd(d);
}

await Admin.create({
  username: 'admin', email: 'admin@serenade.com', password: hash('Admin@1234'), name: 'Center Administrator',
  dob: '1990-01-01', contactNo: '01700000000', qualifications: 'MBA, Healthcare Management', degree: 'MBA',
  emergencyNo: '01700000001', address: 'Bashundhara R/A, Dhaka',
});

const counselorData = [
  { name: 'Dr. Nusrat Jahan', username: 'nusrat', email: 'nusrat@serenade.com', gender: 'Female', age: 38, specialization: 'Anxiety & Depression', degree: 'PhD Clinical Psychology', experience: '12 years', feesPerConsultation: 1500, about: 'Uses CBT and mindfulness-based approaches for anxiety, low mood and stress.' },
  { name: 'Tanvir Ahmed', username: 'tanvir', email: 'tanvir@serenade.com', gender: 'Male', age: 34, specialization: 'Relationship Counseling', degree: 'MS Counseling Psychology', experience: '8 years', feesPerConsultation: 1200, about: 'Helps couples and families improve communication and resolve conflict.' },
  { name: 'Farhana Rahman', username: 'farhana', email: 'farhana@serenade.com', gender: 'Female', age: 41, specialization: 'Trauma & PTSD', degree: 'MPhil Clinical Psychology', experience: '15 years', feesPerConsultation: 2000, about: 'Trauma-informed therapist experienced with EMDR and grief counseling.' },
  { name: 'Arif Hossain', username: 'arif', email: 'arif@serenade.com', gender: 'Male', age: 29, specialization: 'Career & Academic Stress', degree: 'MS Educational Psychology', experience: '4 years', feesPerConsultation: 800, about: 'Works with students and young professionals on stress, motivation and burnout.' },
];
const counselors = await Counselor.insertMany(counselorData.map((c, i) => ({
  ...c, password: hash('Counselor@123'), contactNo: `0181000000${i}`, emergencyNo: `0191000000${i}`,
  address: 'Dhaka', maritalStatus: 'Married', status: 'approved',
  timings: { start: i === 3 ? '14:00' : '10:00', end: i === 3 ? '20:00' : '17:00' },
  workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'], slotDuration: 60,
})));
await Counselor.create({
  name: 'Sadia Islam', username: 'sadia', email: 'sadia@serenade.com', password: hash('Counselor@123'), gender: 'Female', age: 31,
  specialization: 'Child & Adolescent', degree: 'MS Clinical Psychology', experience: '5 years', feesPerConsultation: 1000,
  contactNo: '01810000009', status: 'pending', about: 'Applied through the counselor sign-up form (waiting for admin approval).',
});

const patients = await User.insertMany([
  { username: 'rahim', email: 'rahim@example.com', name: 'Rahim Uddin', age: 24, gender: 'Male', occupation: 'Student', maritalStatus: 'Unmarried', contactNo: '01911111111', emergencyNo: '01922222222', address: 'Mirpur, Dhaka', educationMedium: 'Bangla', upbringingPlace: 'Rajshahi', extracurriculars: 'Football', currentConcerns: 'Exam anxiety and trouble sleeping', selfCare: true, professional: true },
  { username: 'ayesha', email: 'ayesha@example.com', name: 'Ayesha Siddika', age: 29, gender: 'Female', occupation: 'Software Engineer', maritalStatus: 'Married', contactNo: '01933333333', emergencyNo: '01944444444', address: 'Uttara, Dhaka', educationMedium: 'English', upbringingPlace: 'Dhaka', extracurriculars: 'Painting', currentConcerns: 'Work stress and relationship strain', relationship: true, receivedMentalHealthServices: true },
  { username: 'karim', email: 'karim@example.com', name: 'Karim Hasan', age: 35, gender: 'Male', occupation: 'Banker', maritalStatus: 'Married', contactNo: '01955555555', emergencyNo: '01966666666', address: 'Gulshan, Dhaka', educationMedium: 'English', upbringingPlace: 'Chattogram', extracurriculars: 'Reading', currentConcerns: 'Low mood after a family loss', selfCare: true, socialActivity: true },
].map((p) => ({ ...p, password: hash('Patient@123') })));
const [rahim, ayesha, karim] = patients;
const [nusrat, tanvir, farhana, arif] = counselors;

const mk = (patient, counselor, slotDate, slotTime, status, extra = {}) => ({
  patient: patient._id, counselor: counselor._id, slotDate, slotTime, status, amount: counselor.feesPerConsultation,
  active: ['pending', 'approved'].includes(status), reason: extra.reason || '', ...extra,
});
const appts = await Appointment.insertMany([
  mk(rahim, nusrat, workDay(-10), '10:00', 'completed', { isPaid: true, feedbackGiven: true, reason: 'Exam anxiety' }),
  mk(rahim, nusrat, workDay(-3), '11:00', 'completed', { isPaid: true, reason: 'Follow-up' }),
  mk(rahim, nusrat, workDay(2), '10:00', 'approved', { reason: 'Follow-up session' }),
  mk(ayesha, tanvir, workDay(-5), '15:00', 'completed', { isPaid: true, feedbackGiven: true, reason: 'Relationship strain' }),
  mk(ayesha, tanvir, workDay(3), '12:00', 'pending', { reason: 'Would like to continue our sessions', mode: 'online' }),
  mk(karim, farhana, workDay(1), '14:00', 'pending', { reason: 'Grief after losing my father' }),
  mk(karim, arif, workDay(-2), '16:00', 'cancelled', { cancelledBy: 'patient' }),
  mk(ayesha, nusrat, workDay(4), '13:00', 'approved', { reason: 'Work stress', mode: 'online' }),
]);

const recR = await PatientRecord.create({ patient: rahim._id, counselor: nusrat._id, priority: 2, riskLevel: 'moderate',
  medicalHistory: encrypt('No prior psychiatric history. Occasional insomnia since university admission.'),
  currentCondition: encrypt('Anxiety reducing; sleep improving with routine.') });
const recA = await PatientRecord.create({ patient: ayesha._id, counselor: tanvir._id, priority: 3, riskLevel: 'low',
  medicalHistory: encrypt('Attended 4 counseling sessions in 2022 for work stress.'),
  currentCondition: encrypt('Communication with spouse improving.') });
await User.updateOne({ _id: rahim._id }, { assignedCounselor: nusrat._id });

await SessionNote.insertMany([
  { record: recR._id, patient: rahim._id, counselor: nusrat._id, appointment: appts[0]._id, visitDate: new Date(`${appts[0].slotDate}T10:00:00`), moodScore: 4,
    condition: encrypt('High anxiety before exams, 4-5 hours of sleep.'), notes: encrypt('Introduced CBT thought records. Explored catastrophic thinking around grades.'),
    recommendations: encrypt('Practice 4-7-8 breathing twice daily. Keep a sleep diary.'), sharedWithPatient: true },
  { record: recR._id, patient: rahim._id, counselor: nusrat._id, appointment: appts[1]._id, visitDate: new Date(`${appts[1].slotDate}T11:00:00`), moodScore: 6,
    condition: encrypt('Anxiety reducing; sleep improving with routine.'), notes: encrypt('Reviewed thought records; patient reports using breathing exercise. Discussed study schedule.'),
    recommendations: encrypt('Continue sleep diary. Try a 25-minute study / 5-minute break routine.'), sharedWithPatient: true },
  { record: recA._id, patient: ayesha._id, counselor: tanvir._id, appointment: appts[3]._id, visitDate: new Date(`${appts[3].slotDate}T15:00:00`), moodScore: 5,
    condition: encrypt('Stress from long work hours affecting relationship.'), notes: encrypt('Discussed boundaries between work and home. Practised "I" statements.'),
    recommendations: encrypt('Schedule one device-free evening per week.'), sharedWithPatient: false },
]);

await Payment.insertMany([
  { patient: rahim._id, appointment: appts[0]._id, counselor: nusrat._id, amount: 1500, method: 'bkash', accountLast4: '1111', transactionId: 'BK7H2K9LQ1', status: 'paid' },
  { patient: rahim._id, appointment: appts[1]._id, counselor: nusrat._id, amount: 1500, method: 'card', accountLast4: '4242', transactionId: 'CARDLX2P9A', status: 'paid' },
  { patient: ayesha._id, appointment: appts[3]._id, counselor: tanvir._id, amount: 1200, method: 'nagad', accountLast4: '3333', transactionId: 'NG93KD82JD', status: 'paid' },
]);

await Feedback.insertMany([
  { type: 'session', patient: rahim._id, counselor: nusrat._id, appointment: appts[0]._id, rating: 5, comments: 'Very understanding and practical. The breathing exercise really helps.' },
  { type: 'session', patient: ayesha._id, counselor: tanvir._id, appointment: appts[3]._id, rating: 4, comments: 'Helpful session, felt heard.' },
  { type: 'patient', patient: rahim._id, counselor: nusrat._id, comments: 'Engaged and motivated; completes homework between sessions.' },
]);

await Message.insertMany([
  { patient: rahim._id, counselor: nusrat._id, senderRole: 'patient', text: 'Hi Doctor, the breathing exercise is helping. Should I keep the sleep diary every night?', read: true },
  { patient: rahim._id, counselor: nusrat._id, senderRole: 'counselor', text: 'Yes, every night if you can. Bring it to our next session and we will review it together.', read: false },
]);

console.log(`
Seed complete. Demo accounts:
  Admin      admin@serenade.com      / Admin@1234
  Counselor  nusrat@serenade.com     / Counselor@123   (also tanvir@, farhana@, arif@)
  Patient    rahim@example.com       / Patient@123     (also ayesha@, karim@)
  Pending counselor application: sadia@serenade.com (approve it from the admin panel)
`);
await mongoose.disconnect();
