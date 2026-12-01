import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { updateUserSuccess } from '../../redux/user/userSlice';
import { Field, PageHeader } from '../../components/ui';
import { fmtTime } from '../../utils/format';

const DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export default function Schedule() {
  const { currentUser } = useSelector((s) => s.user);
  const dispatch = useDispatch();
  const [f, setF] = useState({
    start: currentUser.timings?.start || '10:00', end: currentUser.timings?.end || '17:00',
    slotDuration: currentUser.slotDuration || 60, workingDays: currentUser.workingDays || [], available: currentUser.available,
  });
  const toggle = (d) => setF({ ...f, workingDays: f.workingDays.includes(d) ? f.workingDays.filter((x) => x !== d) : [...f.workingDays, d] });

  const preview = [];
  const toM = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  for (let t = toM(f.start); t + Number(f.slotDuration) <= toM(f.end); t += Number(f.slotDuration)) preview.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);

  const save = async (e) => {
    e.preventDefault();
    if (toM(f.end) <= toM(f.start)) return toast.error('End time must be after start time');
    const fd = new FormData();
    fd.append('timings', JSON.stringify({ start: f.start, end: f.end }));
    fd.append('workingDays', JSON.stringify(f.workingDays));
    fd.append('slotDuration', f.slotDuration);
    fd.append('available', f.available);
    try { const { data } = await api.put('/account', fd); dispatch(updateUserSuccess(data.user)); toast.success('Schedule saved'); } catch (err) { toastError(err); }
  };

  return (
    <>
      <PageHeader title="My schedule" subtitle="Patients can request any open slot inside these hours. Existing appointments are not affected." />
      <form onSubmit={save} className="card max-w-2xl space-y-5 p-6">
        <label className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
          <span><span className="font-medium">Accepting new requests</span><span className="block text-sm text-slate-500">Turn off when you're on leave or fully booked.</span></span>
          <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} />
        </label>
        <fieldset><legend className="label">Working days</legend>
          <div className="flex flex-wrap gap-2">{DAYS.map((d) => <button type="button" key={d} aria-pressed={f.workingDays.includes(d)} onClick={() => toggle(d)} className={`rounded-lg border px-3 py-2 text-sm ${f.workingDays.includes(d) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}>{d}</button>)}</div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start"><input className="input" type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
          <Field label="End"><input className="input" type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
          <Field label="Session length"><select className="input" value={f.slotDuration} onChange={(e) => setF({ ...f, slotDuration: Number(e.target.value) })}>{[30, 45, 60, 90].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select></Field>
        </div>
        <div><p className="label">Slots patients will see ({preview.length} per day)</p><div className="flex flex-wrap gap-2">{preview.map((s) => <span key={s} className="chip bg-brand-50 text-brand-700">{fmtTime(s)}</span>)}</div></div>
        <button className="btn-primary">Save schedule</button>
      </form>
    </>
  );
}
