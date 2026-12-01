import { useState } from 'react';
import { Field } from './ui';

const DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const blankCounselor = {
  name: '', username: '', email: '', password: '', age: '', gender: '', specialization: '', degree: '', experience: '',
  feesPerConsultation: '', contactNo: '', emergencyNo: '', address: '', maritalStatus: '', about: '',
  start: '10:00', end: '17:00', slotDuration: '60', workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
};

// Shared by "Apply as a counselor" (public) and "Add counselor" (admin).
export default function CounselorForm({ onSubmit, busy, submitLabel, showSchedule = false }) {
  const [f, setF] = useState(blankCounselor);
  const [image, setImage] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleDay = (d) => setF({ ...f, workingDays: f.workingDays.includes(d) ? f.workingDays.filter((x) => x !== d) : [...f.workingDays, d] });

  const submit = (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, k === 'workingDays' ? JSON.stringify(v) : v));
    if (image) fd.append('image', image);
    onSubmit(fd);
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="flex items-center gap-4 sm:col-span-2">
        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs text-slate-400">
          {image ? <img src={URL.createObjectURL(image)} alt="Preview" className="h-full w-full object-cover" /> : 'Photo'}
        </div>
        <label className="btn-secondary cursor-pointer">Upload photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => setImage(e.target.files[0])} /></label>
        <span className="text-xs text-slate-500">Patients are more likely to book when they can see you. JPG/PNG, max 3 MB.</span>
      </div>
      <Field label="Full name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
      <Field label="Username"><input className="input" required value={f.username} onChange={set('username')} /></Field>
      <Field label="Email"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
      <Field label="Password" hint="8+ characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" required value={f.password} onChange={set('password')} /></Field>
      <Field label="Age"><input className="input" type="number" min="21" max="90" required value={f.age} onChange={set('age')} /></Field>
      <Field label="Gender"><select className="input" required value={f.gender} onChange={set('gender')}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
      <Field label="Specialization"><input className="input" required placeholder="e.g. Anxiety & Depression" value={f.specialization} onChange={set('specialization')} /></Field>
      <Field label="Degree / qualification"><input className="input" value={f.degree} onChange={set('degree')} /></Field>
      <Field label="Experience"><input className="input" required placeholder="e.g. 5 years" value={f.experience} onChange={set('experience')} /></Field>
      <Field label="Fee per consultation (BDT)"><input className="input" type="number" min="0" required value={f.feesPerConsultation} onChange={set('feesPerConsultation')} /></Field>
      <Field label="Contact number"><input className="input" type="tel" required value={f.contactNo} onChange={set('contactNo')} /></Field>
      <Field label="Emergency contact"><input className="input" type="tel" value={f.emergencyNo} onChange={set('emergencyNo')} /></Field>
      <Field label="Address" className="sm:col-span-2"><input className="input" value={f.address} onChange={set('address')} /></Field>
      <Field label="About (shown on your public profile)" className="sm:col-span-2"><textarea className="input" rows={3} value={f.about} onChange={set('about')} /></Field>
      {showSchedule && (
        <>
          <Field label="Starts at"><input className="input" type="time" value={f.start} onChange={set('start')} /></Field>
          <Field label="Ends at"><input className="input" type="time" value={f.end} onChange={set('end')} /></Field>
          <Field label="Session length"><select className="input" value={f.slotDuration} onChange={set('slotDuration')}><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option></select></Field>
          <fieldset><legend className="label">Working days</legend>
            <div className="flex flex-wrap gap-1">{DAYS.map((d) => <button type="button" key={d} aria-pressed={f.workingDays.includes(d)} onClick={() => toggleDay(d)} className={`rounded-md border px-2 py-1 text-xs ${f.workingDays.includes(d) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}>{d}</button>)}</div>
          </fieldset>
        </>
      )}
      <div className="sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button></div>
    </form>
  );
}
