import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import { Avatar, BarChart, PageHeader, Spinner, StatCard, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(({ data }) => setD(data)).catch(toastError); }, []);
  if (!d) return <Spinner />;
  const s = d.stats;
  const a = s.appointments;
  const total = Object.values(a).reduce((x, y) => x + y, 0);
  const trend = d.trend.map((t) => ({ ...t, label: new Date(`${t.month}-01T00:00:00`).toLocaleString(undefined, { month: 'short' }) }));
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Center overview" actions={<Link to="/admin/counselors/new" className="btn-primary">Add counselor</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Patients" value={s.patients} accent="sky" />
        <StatCard label="Active counselors" value={s.counselors} hint={s.pendingCounselors ? <Link to="/admin/counselors" className="text-amber-700 hover:underline">{s.pendingCounselors} application(s) to review →</Link> : null} />
        <StatCard label="Requests awaiting decision" value={a.pending || 0} accent="amber" hint={<Link to="/admin/appointments" className="text-brand-700 hover:underline">Review →</Link>} />
        <StatCard label="Revenue collected" value={money(s.revenue)} accent="violet" hint={s.pendingPayments ? <Link to="/admin/payments" className="text-rose-700 hover:underline">{s.pendingPayments} payment(s) to verify →</Link> : null} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Appointment requests, last 6 months</h2>
          <div className="mt-4"><BarChart data={trend} labelKey="label" valueKey="count" /></div>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Appointments by status</h2>
          <ul className="mt-4 space-y-3">
            {['pending', 'approved', 'completed', 'rejected', 'cancelled'].map((k) => (
              <li key={k}>
                <div className="flex justify-between text-sm"><StatusBadge status={k} /><span className="font-semibold">{a[k] || 0}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${total ? ((a[k] || 0) / total) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Latest requests</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {d.latest.map((x) => (
              <li key={x._id} className="flex items-center gap-3 py-3 text-sm">
                <Avatar src={x.patient?.image} name={x.patient?.name || '?'} size={32} />
                <div className="flex-1"><p className="font-medium">{x.patient?.name} → {x.counselor?.name}</p><p className="text-xs text-slate-500">{fmtDate(x.slotDate)} {fmtTime(x.slotTime)}</p></div>
                <StatusBadge status={x.status} />
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Top-rated counselors</h2>
          {d.topCounselors.length === 0 ? <p className="mt-3 text-sm text-slate-500">No ratings yet.</p> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {d.topCounselors.map((c) => (
                <li key={c._id} className="flex items-center gap-3 py-3 text-sm">
                  <Avatar src={c.image} name={c.name} size={32} />
                  <div className="flex-1"><p className="font-medium">{c.name}</p><p className="text-xs text-slate-500">{c.specialization}</p></div>
                  <span className="font-semibold text-amber-500">★ {c.avg}</span><span className="text-xs text-slate-400">({c.n})</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
