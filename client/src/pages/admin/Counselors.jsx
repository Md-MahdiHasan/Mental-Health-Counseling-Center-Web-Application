import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner, StatusBadge, Tabs } from '../../components/ui';
import { money } from '../../utils/format';

export default function AdminCounselors() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('approved');
  const load = () => api.get('/admin/counselors').then(({ data }) => setList(data.counselors)).catch(toastError);
  useEffect(() => { load(); }, []);

  const call = async (fn, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    try { const { data } = await fn(); toast.success(data.message); load(); } catch (e) { toastError(e); }
  };
  if (!list) return <Spinner />;
  const shown = list.filter((c) => c.status === tab);
  const count = (s) => list.filter((c) => c.status === s).length;

  return (
    <>
      <PageHeader title="Counselors" subtitle="Approve applications, manage availability and accounts."
        actions={<><a href="/api/admin/export/counselors" className="btn-secondary">Export CSV</a><Link to="/admin/counselors/new" className="btn-primary">Add counselor</Link></>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'approved', label: 'Active', count: count('approved') }, { value: 'pending', label: 'Applications', count: count('pending') }, { value: 'rejected', label: 'Rejected', count: count('rejected') }]} />
      {shown.length === 0 ? <EmptyState title="No counselors here" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((c) => (
            <div key={c._id} className={`card p-5 ${c.isActive ? '' : 'opacity-60'}`}>
              <div className="flex gap-4">
                <Avatar src={c.image} name={c.name} size={64} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold">{c.name}</p><StatusBadge status={c.status} /></div>
                  <p className="text-sm text-brand-700">{c.specialization}</p>
                  <p className="text-xs text-slate-500">{c.degree} · {c.experience} · {money(c.feesPerConsultation)}</p>
                  <p className="text-xs text-slate-500">{c.email} · {c.contactNo}</p>
                  {c.status === 'approved' && <p className="mt-1 text-xs">{c.available ? <span className="text-emerald-600">● Accepting requests</span> : <span className="text-slate-500">● Not accepting requests</span>}{!c.isActive && <span className="ml-2 text-rose-600">Deactivated</span>}</p>}
                </div>
              </div>
              {c.about && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{c.about}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {c.status !== 'approved' && <button type="button" className="btn-primary btn-sm" onClick={() => call(() => api.patch(`/admin/counselors/${c._id}/status`, { status: 'approved' }))}>Approve</button>}
                {c.status === 'pending' && <button type="button" className="btn-secondary btn-sm" onClick={() => call(() => api.patch(`/admin/counselors/${c._id}/status`, { status: 'rejected' }))}>Reject</button>}
                {c.status === 'approved' && <button type="button" className="btn-secondary btn-sm" onClick={() => call(() => api.patch(`/admin/counselors/${c._id}/availability`))}>{c.available ? 'Mark unavailable' : 'Mark available'}</button>}
                {c.status === 'approved' && <button type="button" className="btn-secondary btn-sm" onClick={() => call(() => api.patch(`/admin/counselors/${c._id}/active`, { isActive: !c.isActive }))}>{c.isActive ? 'Deactivate' : 'Reactivate'}</button>}
                <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => call(() => api.delete(`/admin/counselors/${c._id}`), `Delete ${c.name}? This cannot be undone.`)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
