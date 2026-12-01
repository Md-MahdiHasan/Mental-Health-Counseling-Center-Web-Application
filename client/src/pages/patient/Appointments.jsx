import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, Field, Modal, PageHeader, Spinner, StarInput, StatusBadge, Tabs } from '../../components/ui';
import { fmtDate, fmtTime, isFuture, money } from '../../utils/format';
import PayModal from './PayModal';

export default function PatientAppointments() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [paying, setPaying] = useState(null);
  const [rating, setRating] = useState(null);
  const [fb, setFb] = useState({ rating: 0, comments: '' });

  const load = () => api.get('/patient/appointments').then(({ data }) => setList(data.appointments)).catch(toastError);
  useEffect(() => { load(); }, []);

  const cancel = async (a) => {
    if (!window.confirm(`Cancel your session with ${a.counselor?.name} on ${fmtDate(a.slotDate)}?`)) return;
    try { const { data } = await api.patch(`/patient/appointments/${a._id}/cancel`); toast.success(data.message); load(); } catch (e) { toastError(e); }
  };
  const sendFeedback = async (e) => {
    e.preventDefault();
    if (!fb.rating) return toast.error('Please choose a rating');
    try { const { data } = await api.post(`/patient/appointments/${rating._id}/feedback`, fb); toast.success(data.message); setRating(null); setFb({ rating: 0, comments: '' }); load(); } catch (err) { toastError(err); }
  };

  if (!list) return <Spinner />;
  const groups = {
    upcoming: list.filter((a) => ['pending', 'approved'].includes(a.status) && isFuture(a.slotDate, a.slotTime)),
    past: list.filter((a) => a.status === 'completed' || (a.status === 'approved' && !isFuture(a.slotDate, a.slotTime))),
    closed: list.filter((a) => ['cancelled', 'rejected'].includes(a.status)),
  };
  const shown = groups[tab];

  return (
    <>
      <PageHeader title="My appointments" subtitle="Requests, upcoming sessions and your history." actions={<Link to="/counselors" className="btn-primary">New request</Link>} />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
        { value: 'past', label: 'Past sessions', count: groups.past.length },
        { value: 'closed', label: 'Cancelled / declined', count: groups.closed.length },
      ]} />
      {shown.length === 0 ? <EmptyState title="Nothing here yet" /> : (
        <ul className="space-y-3">
          {shown.map((a) => (
            <li key={a._id} className="card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar src={a.counselor?.image} name={a.counselor?.name || 'Counselor'} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.counselor?.name || 'Counselor removed'}</p>
                  <p className="text-sm text-slate-500">{fmtDate(a.slotDate)} · {fmtTime(a.slotTime)} · {a.mode === 'online' ? 'Online' : 'In person'} · {money(a.amount)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={a.status} />
                  {a.isPaid && <span className="chip bg-emerald-50 text-emerald-700">Paid</span>}
                  {['approved', 'completed'].includes(a.status) && !a.isPaid && <button type="button" className="btn-primary btn-sm" onClick={() => setPaying(a)}>Pay now</button>}
                  {a.status === 'completed' && !a.feedbackGiven && <button type="button" className="btn-secondary btn-sm" onClick={() => setRating(a)}>Rate session</button>}
                  {['pending', 'approved'].includes(a.status) && isFuture(a.slotDate, a.slotTime) && <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => cancel(a)}>Cancel</button>}
                </div>
              </div>
              {(a.reason || a.decisionNote || a.reassignedFrom) && (
                <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
                  {a.reason && <p><span className="text-slate-400">Your note:</span> {a.reason}</p>}
                  {a.decisionNote && <p><span className="text-slate-400">Response:</span> {a.decisionNote}</p>}
                  {a.reassignedFrom && <p className="text-sky-700">This session was reassigned by the center.</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {paying && <PayModal appt={paying} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); load(); }} />}
      <Modal open={Boolean(rating)} onClose={() => setRating(null)} title="How was your session?">
        <form onSubmit={sendFeedback} className="space-y-4">
          <p className="text-sm text-slate-500">Your feedback about {rating?.counselor?.name} helps the center improve. Only your first name is shown publicly.</p>
          <StarInput value={fb.rating} onChange={(r) => setFb({ ...fb, rating: r })} />
          <Field label="Comments (optional)"><textarea className="input" rows={3} value={fb.comments} onChange={(e) => setFb({ ...fb, comments: e.target.value })} /></Field>
          <button className="btn-primary w-full">Submit feedback</button>
        </form>
      </Modal>
    </>
  );
}
