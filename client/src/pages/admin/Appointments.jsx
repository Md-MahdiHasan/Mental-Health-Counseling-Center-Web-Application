import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, Field, Modal, PageHeader, Spinner, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function AdminAppointments() {
  const [list, setList] = useState(null);
  const [counselors, setCounselors] = useState([]);
  const [filter, setFilter] = useState({ status: 'pending', counselor: '', from: '', to: '' });
  const [action, setAction] = useState(null); // { appt, type }
  const [form, setForm] = useState({ note: '', counselorId: '', slotDate: '', slotTime: '' });
  const [slots, setSlots] = useState([]);

  const load = () => api.get('/admin/appointments', { params: filter }).then(({ data }) => setList(data.appointments)).catch(toastError);
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filter]);
  useEffect(() => { api.get('/admin/counselors', { params: { status: 'approved' } }).then(({ data }) => setCounselors(data.counselors)).catch(() => {}); }, []);
  useEffect(() => {
    if (action?.type !== 'reassign' || !form.counselorId || !form.slotDate) { setSlots([]); return; }
    api.get(`/counselors/${form.counselorId}/slots`, { params: { date: form.slotDate } }).then(({ data }) => setSlots(data.slots)).catch(() => setSlots([]));
  }, [action, form.counselorId, form.slotDate]);

  const open = (appt, type) => { setAction({ appt, type }); setForm({ note: '', counselorId: '', slotDate: appt.slotDate, slotTime: appt.slotTime }); };
  const submit = async (e) => {
    e.preventDefault();
    const { appt, type } = action;
    try {
      let res;
      if (type === 'reassign') res = await api.patch(`/admin/appointments/${appt._id}/reassign`, form);
      else if (type === 'cancel') res = await api.patch(`/admin/appointments/${appt._id}/cancel`, { note: form.note });
      else res = await api.patch(`/admin/appointments/${appt._id}/decision`, { decision: type, note: form.note });
      toast.success(res.data.message); setAction(null); load();
    } catch (err) { toastError(err); }
  };
  const setF = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Appointments" subtitle="Approve, deny or reassign appointment requests across the center."
        actions={<a href="/api/admin/export/appointments" className="btn-secondary">Export CSV</a>} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <label><span className="label">Status</span><select className="input" value={filter.status} onChange={setF('status')}><option value="">All</option>{['pending', 'approved', 'completed', 'rejected', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
        <label><span className="label">Counselor</span><select className="input" value={filter.counselor} onChange={setF('counselor')}><option value="">All</option>{counselors.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
        <label><span className="label">From</span><input className="input" type="date" value={filter.from} onChange={setF('from')} /></label>
        <label><span className="label">To</span><input className="input" type="date" value={filter.to} onChange={setF('to')} /></label>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? <EmptyState title="No appointments match" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className="table-th">Patient</th><th className="table-th">Counselor</th><th className="table-th">When</th><th className="table-th">Fee</th><th className="table-th">Status</th><th className="table-th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((a) => (
                <tr key={a._id}>
                  <td className="table-td"><div className="flex items-center gap-2"><Avatar src={a.patient?.image} name={a.patient?.name || '?'} size={30} /><div><p className="font-medium">{a.patient?.name}</p>{a.reason && <p className="max-w-[220px] truncate text-xs text-slate-400" title={a.reason}>{a.reason}</p>}</div></div></td>
                  <td className="table-td">{a.counselor?.name}{a.reassignedFrom && <p className="text-xs text-sky-600">from {a.reassignedFrom.name}</p>}</td>
                  <td className="table-td whitespace-nowrap">{fmtDate(a.slotDate)}<p className="text-xs text-slate-500">{fmtTime(a.slotTime)} · {a.mode}</p></td>
                  <td className="table-td">{money(a.amount)}{a.isPaid && <p className="text-xs text-emerald-600">Paid</p>}</td>
                  <td className="table-td"><StatusBadge status={a.status} />{a.decidedBy?.role && <p className="mt-1 text-xs text-slate-400">by {a.decidedBy.role}</p>}</td>
                  <td className="table-td">
                    <div className="flex flex-wrap justify-end gap-1">
                      {a.status === 'pending' && <><button type="button" className="btn-primary btn-sm" onClick={() => open(a, 'approved')}>Approve</button><button type="button" className="btn-secondary btn-sm" onClick={() => open(a, 'rejected')}>Deny</button></>}
                      {['pending', 'approved'].includes(a.status) && <><button type="button" className="btn-secondary btn-sm" onClick={() => open(a, 'reassign')}>Reassign</button><button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => open(a, 'cancel')}>Cancel</button></>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(action)} onClose={() => setAction(null)} title={{ approved: 'Approve request', rejected: 'Deny request', reassign: 'Reassign to another counselor', cancel: 'Cancel appointment' }[action?.type]}>
        {action && (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-600">{action.appt.patient?.name} with {action.appt.counselor?.name} · {fmtDate(action.appt.slotDate)} {fmtTime(action.appt.slotTime)}</p>
            {action.type === 'reassign' ? (
              <>
                <Field label="New counselor"><select className="input" required value={form.counselorId} onChange={(e) => setForm({ ...form, counselorId: e.target.value, slotTime: '' })}><option value="">Choose…</option>{counselors.filter((c) => c._id !== action.appt.counselor?._id).map((c) => <option key={c._id} value={c._id}>{c.name} · {c.specialization}</option>)}</select></Field>
                <Field label="Date"><input className="input" type="date" required value={form.slotDate} onChange={(e) => setForm({ ...form, slotDate: e.target.value, slotTime: '' })} /></Field>
                {form.counselorId && (
                  <div><p className="label">Time</p>
                    {slots.length === 0 ? <p className="text-sm text-slate-500">No slots for this counselor on that date.</p> : (
                      <div className="grid grid-cols-4 gap-2">{slots.map((s) => <button key={s.time} type="button" disabled={s.booked} onClick={() => setForm({ ...form, slotTime: s.time })} className={`rounded-md border px-2 py-1.5 text-xs ${s.booked ? 'border-slate-100 text-slate-300 line-through' : form.slotTime === s.time ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200'}`}>{fmtTime(s.time)}</button>)}</div>
                    )}
                  </div>
                )}
                <button className="btn-primary w-full" disabled={!form.counselorId || !form.slotTime}>Reassign</button>
              </>
            ) : (
              <>
                <Field label="Note to patient and counselor (optional)"><textarea className="input" rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
                <button className={action.type === 'approved' ? 'btn-primary w-full' : 'btn-danger w-full'}>Confirm</button>
              </>
            )}
          </form>
        )}
      </Modal>
    </>
  );
}
