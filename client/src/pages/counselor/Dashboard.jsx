import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner, StatCard } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function CounselorDashboard() {
  const { currentUser } = useSelector((s) => s.user);
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/counselor/dashboard').then(({ data }) => setD(data)).catch(toastError); }, []);
  if (!d) return <Spinner />;
  const s = d.stats;
  return (
    <>
      <PageHeader title={`Good day, ${currentUser.name}`} subtitle={currentUser.available ? 'You are accepting new requests.' : 'You are currently not accepting new requests.'}
        actions={<Link to="/counselor/schedule" className="btn-secondary">Edit schedule</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Requests to review" value={s.pending} accent="amber" />
        <StatCard label="Upcoming approved" value={s.approved} />
        <StatCard label="Patients" value={s.patients} accent="sky" hint={`${s.completed} sessions completed`} />
        <StatCard label="Rating" value={s.rating ? `${s.rating}★` : '—'} accent="violet" hint={`${s.reviews} reviews · ${money(s.earnings)} earned`} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Today's sessions</h2>
          {d.today.length === 0 ? <EmptyState title="No sessions today" /> : (
            <ul className="card divide-y divide-slate-100">
              {d.today.map((a) => (
                <li key={a._id} className="flex items-center gap-3 p-4">
                  <span className="w-20 text-sm font-semibold text-brand-700">{fmtTime(a.slotTime)}</span>
                  <Avatar src={a.patient?.image} name={a.patient?.name} size={36} />
                  <Link to={`/counselor/patients/${a.patient?._id}`} className="flex-1 font-medium hover:text-brand-700">{a.patient?.name}</Link>
                  <span className="text-xs text-slate-500">{a.mode}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">New requests</h2><Link to="/counselor/appointments" className="text-sm text-brand-700 hover:underline">Review all →</Link></div>
          {d.pendingRequests.length === 0 ? <EmptyState title="No pending requests" /> : (
            <ul className="card divide-y divide-slate-100">
              {d.pendingRequests.map((a) => (
                <li key={a._id} className="flex items-center gap-3 p-4">
                  <Avatar src={a.patient?.image} name={a.patient?.name} size={36} />
                  <div className="flex-1"><p className="font-medium">{a.patient?.name}</p><p className="text-xs text-slate-500">{a.patient?.age} · {a.patient?.gender}</p></div>
                  <div className="text-right text-sm"><p>{fmtDate(a.slotDate)}</p><p className="text-slate-500">{fmtTime(a.slotTime)}</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
