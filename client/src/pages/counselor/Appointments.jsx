import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, Field, Modal, PageHeader, Spinner, StatusBadge, Tabs } from '../../components/ui';
import { fmtDate, fmtTime, isFuture } from '../../utils/format';

export default function CounselorAppointments() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('pending');
  const [decision, setDecision] = useState(null); // { appt, type }
  const [note, setNote] = useState('');

  const load = () => api.get('/counselor/appointments').then(({ data }) => setList(data.appointments)).catch(toastError);
  useEffect(() => { load(); }, []);

  const act = async () => {
    const { appt, type } = decision;
    try {
      const url = type === 'cancel' ? `/counselor/appointments/${appt._id}/cancel` : `/counselor/appointments/${appt._id}/decision`;
      const { data } = await api.patch(url, type === 'cancel' ? { note } : { decision: type, note });
      toast.success(data.message); setDecision(null); setNote(''); load();
    } catch (e) { toastError(e); }
  };
  const complete = async (a) => {
    try { const { data } = await api.patch(`/counselor/appointments/${a._id}/complete`); toast.success(data.message); load(); } catch (e) { toastError(e); }
  };

  if (!list) return <Spinner />;
  const by = (s) => list.filter((a) => a.status === s);
  const shown = tab === 'closed' ? list.filter((a) => ['rejected', 'cancelled'].includes(a.status)) : by(tab);
  if (tab === 'approved') shown.sort((a, b) => `${a.slotDate}${a.slotTime}`.localeCompare(`${b.slotDate}${b.slotTime}`));

  return (
    <>
      <PageHeader title="Appointments" subtitle="Approve or decline requests, and mark sessions complete." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'pending', label: 'Requests', count: by('pending').length },
        { value: 'approved', label: 'Approved', count: by('approved').length },
        { value: 'completed', label: 'Completed', count: by('completed').length },
        { value: 'closed', label: 'Declined / cancelled' },
      ]} />
      {shown.length === 0 ? <EmptyState title="Nothing here" /> : (
        <ul className="space-y-3">
          {shown.map((a) => (
            <li key={a._id} className="card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar src={a.patient?.image} name={a.patient?.name || 'Patient'} size={44} />
                <div className="min-w-0 flex-1">
                  <Link to={`/counselor/patients/${a.patient?._id}`} className="font-semibold hover:text-brand-700">{a.patient?.name || 'Deleted patient'}</Link>
                  <p className="text-sm text-slate-500">{fmtDate(a.slotDate)} · {fmtTime(a.slotTime)} · {a.mode === 'online' ? 'Online' : 'In person'}{a.isPaid ? ' · Paid' : ''}</p>
                </div>
                <StatusBadge status={a.status} />
                <div className="flex gap-2">
                  {a.status === 'pending' && <><button type="button" className="btn-primary btn-sm" onClick={() => setDecision({ appt: a, type: 'approved' })}>Approve</button><button type="button" className="btn-secondary btn-sm" onClick={() => setDecision({ appt: a, type: 'rejected' })}>Decline</button></>}
                  {a.status === 'approved' && !isFuture(a.slotDate, a.slotTime) && <button type="button" className="btn-primary btn-sm" onClick={() => complete(a)}>Mark completed</button>}
                  {a.status === 'approved' && isFuture(a.slotDate, a.slotTime) && <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => setDecision({ appt: a, type: 'cancel' })}>Cancel</button>}
                  {a.status === 'completed' && <Link to={`/counselor/patients/${a.patient?._id}?note=${a._id}`} className="btn-secondary btn-sm">Add session note</Link>}
                </div>
              </div>
              {(a.reason || a.decisionNote) && <div className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-600">{a.reason && <p><span className="text-slate-400">Patient's note:</span> {a.reason}</p>}{a.decisionNote && <p><span className="text-slate-400">Response:</span> {a.decisionNote}</p>}</div>}
            </li>
          ))}
        </ul>
      )}
      <Modal open={Boolean(decision)} onClose={() => setDecision(null)} title={decision?.type === 'approved' ? 'Approve request' : decision?.type === 'rejected' ? 'Decline request' : 'Cancel session'}>
        <p className="text-sm text-slate-600">{decision?.appt.patient?.name} · {decision && fmtDate(decision.appt.slotDate)} at {decision && fmtTime(decision.appt.slotTime)}</p>
        <Field label="Message to the patient (optional)" className="mt-4"><textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={decision?.type === 'approved' ? 'e.g. Looking forward to meeting you. Please arrive 10 minutes early.' : 'e.g. I am unavailable then. Please choose another time.'} /></Field>
        <div className="mt-4 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setDecision(null)}>Back</button><button type="button" className={decision?.type === 'approved' ? 'btn-primary' : 'btn-danger'} onClick={act}>Confirm</button></div>
      </Modal>
    </>
  );
}
