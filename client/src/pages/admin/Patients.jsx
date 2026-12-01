import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, Field, Modal, PageHeader, Spinner, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function AdminPatients() {
  const [list, setList] = useState(null);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [counselors, setCounselors] = useState([]);
  const load = () => api.get('/admin/patients', { params: { search } }).then(({ data }) => setList(data.patients)).catch(toastError);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [search]);
  useEffect(() => { api.get('/admin/counselors', { params: { status: 'approved' } }).then(({ data }) => setCounselors(data.counselors)).catch(() => {}); }, []);

  const openDetail = async (id) => { try { const { data } = await api.get(`/admin/patients/${id}`); setDetail(data); } catch (e) { toastError(e); } };
  const act = async (fn, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    try { const { data } = await fn(); toast.success(data.message); load(); if (detail) openDetail(detail.patient._id); } catch (e) { toastError(e); }
  };

  return (
    <>
      <PageHeader title="Patients" subtitle="All registered patients. This replaces the old spreadsheet."
        actions={<><input className="input w-64" placeholder="Search name, email, phone" aria-label="Search patients" value={search} onChange={(e) => setSearch(e.target.value)} /><a href="/api/admin/export/patients" className="btn-secondary">Export CSV</a></>} />
      {!list ? <Spinner /> : list.length === 0 ? <EmptyState title="No patients found" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className="table-th">Patient</th><th className="table-th">Contact</th><th className="table-th">Age / gender</th><th className="table-th">Assigned counselor</th><th className="table-th">Joined</th><th className="table-th">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p._id} className="cursor-pointer hover:bg-slate-50" onClick={() => openDetail(p._id)}>
                  <td className="table-td"><div className="flex items-center gap-2"><Avatar src={p.image} name={p.name} size={30} /><div><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.email}</p></div></div></td>
                  <td className="table-td">{p.contactNo}</td>
                  <td className="table-td">{p.age} · {p.gender}</td>
                  <td className="table-td">{p.assignedCounselor?.name || <span className="text-slate-400">—</span>}</td>
                  <td className="table-td">{fmtDate(p.createdAt)}</td>
                  <td className="table-td">{p.isActive ? <span className="chip bg-emerald-50 text-emerald-700">Active</span> : <span className="chip bg-slate-200">Deactivated</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal wide open={Boolean(detail)} onClose={() => setDetail(null)} title="Patient details">
        {detail && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar src={detail.patient.image} name={detail.patient.name} size={60} />
              <div className="flex-1"><p className="text-lg font-semibold">{detail.patient.name}</p><p className="text-sm text-slate-500">{detail.patient.email} · {detail.patient.contactNo} · Emergency {detail.patient.emergencyNo || '—'}</p></div>
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-slate-500">Sessions recorded</p><p className="text-lg font-semibold">{detail.visits}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-slate-500">Priority / risk</p><p className="text-lg font-semibold">{detail.record ? <>P{detail.record.priority} · <span className="capitalize">{detail.record.riskLevel}</span></> : '—'}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-slate-500">Total paid</p><p className="text-lg font-semibold">{money(detail.payments.filter((x) => x.status === 'paid').reduce((s, x) => s + x.amount, 0))}</p></div>
            </div>
            <Field label="Assigned counselor">
              <select className="input" value={detail.patient.assignedCounselor?._id || ''} onChange={(e) => act(() => api.patch(`/admin/patients/${detail.patient._id}/assign`, { counselorId: e.target.value }))}>
                <option value="">Not assigned</option>{counselors.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.specialization}</option>)}
              </select>
            </Field>
            <div>
              <p className="label">Appointments</p>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100 text-sm">
                {detail.appointments.length === 0 && <li className="p-3 text-slate-500">None</li>}
                {detail.appointments.map((a) => <li key={a._id} className="flex items-center justify-between p-3"><span>{fmtDate(a.slotDate)} {fmtTime(a.slotTime)} · {a.counselor?.name}</span><StatusBadge status={a.status} /></li>)}
              </ul>
            </div>
            <p className="text-xs text-slate-500">Clinical notes are visible only to counselors.</p>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" className="btn-secondary" onClick={() => act(() => api.patch(`/admin/patients/${detail.patient._id}/active`, { isActive: !detail.patient.isActive }))}>{detail.patient.isActive ? 'Deactivate account' : 'Reactivate account'}</button>
              <button type="button" className="btn-danger" onClick={() => act(() => api.delete(`/admin/patients/${detail.patient._id}`), `Delete ${detail.patient.name} and ALL their data? This cannot be undone.`).then(() => setDetail(null))}>Delete patient</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
