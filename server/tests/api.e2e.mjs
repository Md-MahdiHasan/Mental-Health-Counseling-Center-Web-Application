// End-to-end API test. Run against a FRESHLY seeded database:
//   npm run seed:reset (from the project root), start the server, then: npm run test:e2e --prefix server
const B = process.env.API_URL || 'http://localhost:3000/api';
let fails = 0, passes = 0;
function client() {
  let cookie = '';
  return async (method, path, body, isForm) => {
    const opts = { method, headers: {} };
    if (cookie) opts.headers.cookie = cookie;
    if (body && !isForm) { opts.headers['content-type'] = 'application/json'; opts.body = JSON.stringify(body); }
    if (isForm) opts.body = body;
    const r = await fetch(B + path, opts);
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, data: ct.includes('json') ? await r.json() : await r.text() };
  };
}
const check = (name, cond, extra) => { if (cond) passes++; else { fails++; console.log('FAIL', name, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); } };
const ymdOff = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

const anon = client(), pat = client(), cou = client(), adm = client(), newp = client();
// public
let r = await anon('GET', '/counselors'); check('list counselors', r.data.counselors?.length === 4, r.data);
const nusrat = r.data.counselors.find(c => c.name.includes('Nusrat'));
check('rating present', nusrat.rating === 5, nusrat);
check('no email leak', nusrat.email === undefined);
r = await anon('GET', '/counselors?search=trauma'); check('search', r.data.counselors.length === 1, r.data);
r = await anon('GET', '/counselors/specializations'); check('specs', r.data.specializations.length === 4);
r = await anon('GET', `/counselors/${nusrat._id}`); check('detail', r.data.reviews.length === 1, r.data);
r = await anon('GET', '/counselors/xyz'); check('bad id 404', r.status === 404);
// find a working day at least 2 days ahead
let date; for (let i = 2; i < 10; i++) { const d = ymdOff(i); if ([0,1,2,3,4].includes(d.getDay())) { date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; break; } }
r = await anon('GET', `/counselors/${nusrat._id}/slots?date=${date}`); check('slots', r.data.slots?.length === 7, r.data);
// auth
r = await anon('GET', '/patient/appointments'); check('unauth 401', r.status === 401);
r = await pat('POST', '/auth/signin', { email: 'rahim@example.com', password: 'wrong' }); check('wrong pw', r.status === 401);
r = await pat('POST', '/auth/signin', { email: 'rahim@example.com', password: 'Patient@123' }); check('patient signin', r.data.user?.roleName === 'patient', r.data);
r = await pat('GET', '/admin/stats'); check('rbac 403', r.status === 403);
r = await cou('POST', '/auth/signin', { email: 'nusrat@serenade.com', password: 'Counselor@123' }); check('counselor signin', r.data.user?.roleName === 'counselor');
r = await adm('POST', '/auth/signin', { email: 'admin@serenade.com', password: 'Admin@1234' }); check('admin signin', r.data.user?.roleName === 'admin');
r = await anon('POST', '/auth/signin', { email: 'sadia@serenade.com', password: 'Counselor@123' }); check('pending counselor blocked', r.status === 403);
// signup
r = await newp('POST', '/auth/signup', { name: 'Test P', username: 'testp', email: 'testp@example.com', password: 'abc12345', age: 22, gender: 'Female', contactNo: '01900000000' });
check('signup', r.status === 201, r.data);
r = await newp('POST', '/auth/signup', { name: 'Test P', username: 'testp', email: 'testp@example.com', password: 'abc12345', age: 22, gender: 'Female', contactNo: '01900000000' });
check('dup signup 409', r.status === 409);
r = await newp('POST', '/auth/signin', { email: 'testp@example.com', password: 'abc12345' }); check('new signin', r.status === 200);
// patient dashboard
r = await pat('GET', '/patient/dashboard'); check('pdash', r.data.stats?.completed === 2, r.data);
// booking
r = await newp('POST', '/patient/appointments', { counselorId: nusrat._id, slotDate: date, slotTime: '11:00', reason: 'test' });
check('book', r.status === 201, r.data); const apptId = r.data.appointment?._id;
r = await pat('POST', '/patient/appointments', { counselorId: nusrat._id, slotDate: date, slotTime: '11:00' }); check('double book 409', r.status === 409, r.data);
r = await pat('POST', '/patient/appointments', { counselorId: nusrat._id, slotDate: date, slotTime: '11:30' }); check('invalid slot 400', r.status === 400);
r = await anon('GET', `/counselors/${nusrat._id}/slots?date=${date}`); check('slot shows booked', r.data.slots.find(s => s.time === '11:00')?.booked === true);
// pay before approval
r = await newp('POST', `/patient/appointments/${apptId}/pay`, { method: 'bkash' }); check('pay before approval blocked', r.status === 400);
// counselor
r = await cou('GET', '/counselor/dashboard'); check('cdash', r.status === 200 && r.data.stats.pending >= 1, r.data);
r = await cou('PATCH', `/counselor/appointments/${apptId}/decision`, { decision: 'approved', note: 'See you' }); check('approve', r.status === 200, r.data);
r = await cou('PATCH', `/counselor/appointments/${apptId}/decision`, { decision: 'rejected' }); check('re-decide blocked', r.status === 400);
r = await cou('PATCH', `/counselor/appointments/${apptId}/complete`); check('future complete blocked', r.status === 400);
// notifications
r = await newp('GET', '/notifications'); check('patient notified', r.data.notifications?.some(n => n.title.includes('approved')), r.data);
// payments
r = await newp('POST', `/patient/appointments/${apptId}/pay`, { method: 'card', cardNumber: '4242424242424241', expiry: '12/30', cvc: '123' }); check('bad luhn', r.status === 400);
r = await newp('POST', `/patient/appointments/${apptId}/pay`, { method: 'bkash', accountNumber: '01911112222', transactionId: 'ABCD1234XY' }); check('bkash pay', r.status === 201 && r.data.payment.status === 'pending', r.data);
r = await newp('POST', `/patient/appointments/${apptId}/pay`, { method: 'bkash', accountNumber: '01911112222', transactionId: 'ABCD1234XY' }); check('pending dup blocked', r.status === 400);
r = await adm('GET', '/admin/payments?status=pending'); const payId = r.data.payments?.[0]?._id; check('admin sees pending pay', Boolean(payId), r.data);
r = await adm('PATCH', `/admin/payments/${payId}`, { status: 'paid' }); check('verify pay', r.status === 200, r.data);
r = await newp('GET', '/patient/appointments'); check('appt paid', r.data.appointments[0].isPaid === true, r.data);
// messaging
const me = (await newp('GET', '/auth/me')).data.user;
r = await newp('GET', '/messages/contacts'); check('contacts', r.data.contacts?.length === 1, r.data);
r = await newp('POST', `/messages/${nusrat._id}`, { text: 'Hello doctor' }); check('send msg', r.status === 201, r.data);
r = await cou('GET', `/messages/${me._id}`); check('counselor reads', r.data.messages?.length === 1, r.data);
r = await cou('POST', `/messages/${me._id}`, { text: 'Hi!' }); check('reply', r.status === 201);
const tanvir = (await anon('GET', '/counselors?search=Tanvir')).data.counselors[0];
r = await newp('POST', `/messages/${tanvir._id}`, { text: 'x' }); check('msg not allowed', r.status === 403);
// records
r = await cou('GET', '/counselor/patients'); check('patients list', r.data.patients?.some(p => p._id === me._id), r.data);
r = await cou('PUT', `/counselor/patients/${me._id}/record`, { priority: 1, riskLevel: 'high', medicalHistory: 'hist' }); check('update record', r.status === 200, r.data);
r = await cou('POST', `/counselor/patients/${me._id}/notes`, { notes: 'private', condition: 'cond', recommendations: 'rec', sharedWithPatient: true, moodScore: 7 }); check('add note', r.status === 201, r.data);
const noteId = r.data.note?._id;
r = await cou('PUT', `/counselor/notes/${noteId}`, { notes: 'edited' }); check('edit note', r.data.note?.notes === 'edited', r.data);
r = await cou('GET', `/counselor/patients/${me._id}`); check('detail decrypts', r.data.record?.medicalHistory === 'hist' && r.data.notes[0].notes === 'edited', r.data);
r = await newp('GET', '/patient/record'); check('patient sees rec only', r.data.visits?.[0]?.recommendations === 'rec' && r.data.visits[0].notes === undefined, r.data);
r = await cou('POST', `/counselor/patients/${me._id}/feedback`, { comments: 'good' }); check('c feedback', r.status === 201);
const ayeshaId = (await adm('GET', '/admin/patients?search=ayesha')).data.patients[0]._id;
r = await cou('GET', `/counselor/patients/${ayeshaId}`); check('ayesha visible to nusrat (has appt)', r.status === 200);
const karimId = (await adm('GET', '/admin/patients?search=karim')).data.patients[0]._id;
r = await cou('GET', `/counselor/patients/${karimId}`); check('karim not visible to nusrat', r.status === 403);
// patient feedback on completed (seeded appt 2 rahim completed, no feedback)
r = await pat('GET', '/patient/appointments'); const comp = r.data.appointments.find(a => a.status === 'completed' && !a.feedbackGiven);
r = await pat('POST', `/patient/appointments/${comp._id}/feedback`, { rating: 4, comments: 'nice' }); check('feedback', r.status === 201, r.data);
r = await pat('POST', `/patient/appointments/${comp._id}/feedback`, { rating: 4 }); check('dup feedback', r.status === 400);
// admin
r = await adm('GET', '/admin/stats'); check('stats', r.data.stats?.patients === 4 && r.data.trend.length === 6, r.data);
r = await adm('GET', '/admin/appointments?status=pending'); const pend = r.data.appointments; check('admin pending', pend.length >= 2, r.data);
const karimAppt = pend.find(a => a.patient.name.includes('Karim'));
// reassign karim (farhana 14:00) to arif at a valid slot
const arif = (await anon('GET', '/counselors?search=Arif')).data.counselors[0];
r = await adm('PATCH', `/admin/appointments/${karimAppt._id}/reassign`, { counselorId: arif._id, slotDate: date, slotTime: '15:00' }); check('reassign', r.status === 200, r.data);
r = await adm('PATCH', `/admin/appointments/${karimAppt._id}/decision`, { decision: 'approved' }); check('admin approve', r.status === 200, r.data);
const ayAppt = pend.find(a => a.patient.name.includes('Ayesha'));
r = await adm('PATCH', `/admin/appointments/${ayAppt._id}/decision`, { decision: 'rejected', note: 'no' }); check('admin reject', r.status === 200);
r = await adm('GET', '/admin/counselors?status=pending'); const sadia = r.data.counselors[0];
r = await adm('PATCH', `/admin/counselors/${sadia._id}/status`, { status: 'approved' }); check('approve counselor', r.status === 200);
r = await anon('POST', '/auth/signin', { email: 'sadia@serenade.com', password: 'Counselor@123' }); check('sadia signin', r.status === 200);
const fd = new FormData(); Object.entries({ name: 'New C', username: 'newc', email: 'newc@x.com', password: 'abc12345', age: 30, gender: 'Male', specialization: 'Grief', experience: '3 years', feesPerConsultation: 900, contactNo: '0171', workingDays: JSON.stringify(['Sat']) }).forEach(([k, v]) => fd.append(k, String(v)));
fd.append('image', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')], { type: 'image/png' }), 'a.png');
r = await adm('POST', '/admin/counselors', fd, true); check('create counselor w/ image', r.status === 201 && r.data.counselor.image.startsWith('/uploads/'), r.data);
r = await adm('PATCH', `/admin/patients/${karimId}/assign`, { counselorId: nusrat._id }); check('assign', r.status === 200, r.data);
r = await cou('GET', `/counselor/patients/${karimId}`); check('karim visible after assign', r.status === 200);
r = await adm('GET', '/admin/export/appointments'); check('csv', typeof r.data === 'string' && r.data.includes('Patient'), r.data);
r = await adm('POST', '/admin/admins', { name: 'A2', username: 'a2', email: 'a2@x.com', password: 'abc12345' }); check('create admin', r.status === 201);
r = await adm('PATCH', `/admin/counselors/${tanvir._id}/availability`); check('toggle avail', r.data.available === false);
r = await adm('PATCH', `/admin/patients/${karimId}/active`, { isActive: false }); check('deactivate', r.status === 200);
r = await anon('POST', '/auth/signin', { email: 'karim@example.com', password: 'Patient@123' }); check('deactivated blocked', r.status === 403);
// cancel frees slot
r = await newp('POST', '/patient/appointments', { counselorId: nusrat._id, slotDate: date, slotTime: '13:00' }); const a2 = r.data.appointment._id;
r = await newp('PATCH', `/patient/appointments/${a2}/cancel`); check('cancel', r.status === 200);
r = await pat('POST', '/patient/appointments', { counselorId: nusrat._id, slotDate: date, slotTime: '13:00' }); check('rebook freed slot', r.status === 201, r.data);
// account
const up = new FormData(); up.append('occupation', 'Tester'); up.append('contactNo', '01911111111');
r = await newp('PUT', '/account', up, true); check('update profile', r.data.user?.occupation === 'Tester' && r.data.user.contactNo === '01911111111', r.data);
const sch = new FormData(); sch.append('timings', JSON.stringify({ start: '09:00', end: '12:00' })); sch.append('available', 'false'); sch.append('workingDays', JSON.stringify(['Sun']));
r = await cou('PUT', '/account', sch, true); check('schedule', r.data.user?.timings?.start === '09:00' && r.data.user.available === false && r.data.user.workingDays.length === 1, r.data);
r = await newp('PUT', '/account/password', { currentPassword: 'abc12345', newPassword: 'newpass123' }); check('change pw', r.status === 200);
// 2FA
r = await newp('PUT', '/account/2fa', { enabled: true }); check('2fa on', r.data.user?.twoFactorEnabled === true);
const n2 = client();
r = await n2('POST', '/auth/signin', { email: 'testp@example.com', password: 'newpass123' }); check('2fa required', r.data.twoFactorRequired && r.data.devCode, r.data);
const temp = r.data.tempToken, code = r.data.devCode;
r = await n2('GET', '/patient/appointments'); check('no access before 2fa', r.status === 401);
r = await n2('POST', '/auth/verify-2fa', { tempToken: temp, code: '000000' === code ? '111111' : '000000' }); check('bad code', r.status === 400);
r = await n2('POST', '/auth/verify-2fa', { tempToken: temp, code }); check('2fa ok', r.status === 200, r.data);
r = await n2('GET', '/patient/appointments'); check('access after 2fa', r.status === 200);
// forgot
r = await anon('POST', '/auth/forgot-password', { email: 'testp@example.com' }); check('forgot', Boolean(r.data.devCode), r.data);
r = await anon('POST', '/auth/reset-password', { email: 'testp@example.com', code: r.data.devCode, newPassword: 'reset1234' }); check('reset', r.status === 200, r.data);
r = await n2('POST', '/auth/signout'); 
// delete account
r = await newp('DELETE', '/account'); check('delete account', r.status === 200, r.data);
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
