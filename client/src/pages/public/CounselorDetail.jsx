import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, Spinner, Stars, Field } from '../../components/ui';
import { fmtDate, fmtTime, money, toYMD } from '../../utils/format';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CounselorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useSelector((s) => s.user);
  const [c, setC] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState('in-person');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/counselors/${id}`).then(({ data }) => { setC(data.counselor); setReviews(data.reviews); })
      .catch((e) => { toastError(e); navigate('/counselors'); });
  }, [id, navigate]);

  const days = useMemo(() => {
    if (!c) return [];
    const out = [];
    const d = new Date();
    for (let i = 0; out.length < 10 && i < 21; i += 1) {
      const x = new Date(d); x.setDate(d.getDate() + i);
      if (c.workingDays?.includes(DAY[x.getDay()])) out.push(x);
    }
    return out;
  }, [c]);

  useEffect(() => { if (days.length && !date) setDate(toYMD(days[0])); }, [days, date]);
  useEffect(() => {
    if (!date) return;
    setSlots(null); setTime('');
    api.get(`/counselors/${id}/slots`, { params: { date } }).then(({ data }) => setSlots(data.slots)).catch(() => setSlots([]));
  }, [date, id]);

  const book = async () => {
    if (!currentUser) { toast.info('Please sign in to request an appointment'); return navigate('/sign-in', { state: { from: `/counselors/${id}` } }); }
    if (currentUser.roleName !== 'patient') return toast.warn('Only patient accounts can book appointments');
    setBusy(true);
    try {
      const { data } = await api.post('/patient/appointments', { counselorId: id, slotDate: date, slotTime: time, reason, mode });
      toast.success(data.message);
      navigate('/patient/appointments');
    } catch (e) {
      toastError(e);
      if (e.response?.status === 409) { const { data } = await api.get(`/counselors/${id}/slots`, { params: { date } }); setSlots(data.slots); setTime(''); }
    } finally { setBusy(false); }
  };

  if (!c) return <Spinner />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link to="/counselors" className="text-sm text-brand-700 hover:underline">← All counselors</Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card flex flex-col gap-6 p-6 sm:flex-row">
            {c.image ? <img src={c.image} alt={c.name} className="h-40 w-40 rounded-xl object-cover" /> : <Avatar name={c.name} size={140} className="rounded-xl" />}
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{c.name}</h1>
              <p className="text-brand-700">{c.specialization}</p>
              <p className="mt-1 text-sm text-slate-500">{c.degree}{c.degree && ' · '}{c.experience} experience</p>
              <div className="mt-2 flex items-center gap-2 text-sm">
                {c.rating ? <><Stars value={c.rating} /><span className="text-slate-500">{c.rating} ({c.reviews} reviews)</span></> : <span className="text-slate-400">No reviews yet</span>}
              </div>
              <p className="mt-4 text-slate-600">{c.about || 'No description provided.'}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-slate-500">Fee</dt><dd className="font-semibold">{money(c.feesPerConsultation)}</dd></div>
                <div><dt className="text-slate-500">Hours</dt><dd className="font-semibold">{fmtTime(c.timings?.start)} – {fmtTime(c.timings?.end)}</dd></div>
                <div><dt className="text-slate-500">Days</dt><dd className="font-semibold">{c.workingDays?.join(', ')}</dd></div>
              </dl>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="text-lg font-semibold">What patients say</h2>
            {reviews.length === 0 ? <p className="mt-2 text-sm text-slate-500">No reviews yet.</p> : (
              <ul className="mt-3 divide-y divide-slate-100">
                {reviews.map((r) => (
                  <li key={r._id} className="py-3">
                    <div className="flex items-center justify-between"><Stars value={r.rating} size="text-sm" /><span className="text-xs text-slate-400">{fmtDate(r.createdAt)}</span></div>
                    {r.comments && <p className="mt-1 text-sm text-slate-600">“{r.comments}”</p>}
                    <p className="mt-1 text-xs text-slate-400">— {r.by}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold">Request an appointment</h2>
          {!c.available ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This counselor isn't taking new requests right now.</p> : (
            <>
              <p className="mt-1 text-xs text-slate-500">Requests are reviewed by the counselor or the center before they're confirmed.</p>
              <p className="label mt-4">Date</p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {days.map((d) => {
                  const v = toYMD(d);
                  return (
                    <button key={v} type="button" onClick={() => setDate(v)} aria-pressed={date === v}
                      className={`flex min-w-[56px] flex-col items-center rounded-lg border px-2 py-2 text-xs ${date === v ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 hover:border-brand-300'}`}>
                      <span>{DAY[d.getDay()]}</span><span className="text-base font-bold">{d.getDate()}</span><span>{d.toLocaleString(undefined, { month: 'short' })}</span>
                    </button>
                  );
                })}
              </div>
              <p className="label mt-3">Time</p>
              {slots === null ? <p className="text-sm text-slate-500">Loading slots…</p> : slots.length === 0 ? <p className="text-sm text-slate-500">No open slots on this day.</p> : (
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((s) => (
                    <button key={s.time} type="button" disabled={s.booked} onClick={() => setTime(s.time)} aria-pressed={time === s.time}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium ${s.booked ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through' : time === s.time ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 hover:border-brand-300'}`}>
                      {fmtTime(s.time)}
                    </button>
                  ))}
                </div>
              )}
              <Field label="Session type" className="mt-4">
                <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="in-person">In person at the center</option><option value="online">Online (video call)</option>
                </select>
              </Field>
              <Field label="What would you like to talk about? (optional)" className="mt-3">
                <textarea className="input" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <button type="button" className="btn-primary mt-4 w-full" disabled={!time || busy} onClick={book}>
                {busy ? 'Sending…' : time ? `Request ${fmtDate(date, { year: undefined })} at ${fmtTime(time)}` : 'Choose a time'}
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
