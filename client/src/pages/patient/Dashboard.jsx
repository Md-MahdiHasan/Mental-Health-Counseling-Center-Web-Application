import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner, StatCard, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function PatientDashboard() {
  const { currentUser } = useSelector((s) => s.user);
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/patient/dashboard').then(({ data }) => setD(data)).catch(toastError); }, []);
  if (!d) return <Spinner />;
  return (
    <>
      <PageHeader title={`Hello, ${currentUser.name.split(' ')[0]}`} subtitle="Here's what's coming up in your care."
        actions={<Link to="/counselors" className="btn-primary">Book a session</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Sessions completed" value={d.stats.completed} />
        <StatCard label="Waiting for approval" value={d.stats.pending} accent="amber" />
        <StatCard label="Awaiting payment" value={d.stats.unpaid} accent="rose" hint={d.stats.unpaid ? <Link className="text-brand-700 hover:underline" to="/patient/appointments">Pay now →</Link> : null} />
        <StatCard label="Total paid" value={money(d.stats.totalPaid)} accent="sky" />
      </div>
      <h2 className="mb-3 mt-8 text-lg font-semibold">Upcoming sessions</h2>
      {d.upcoming.length === 0 ? (
        <EmptyState title="No upcoming sessions" text="When you request an appointment it will show up here." action={<Link to="/counselors" className="btn-primary">Find a counselor</Link>} />
      ) : (
        <ul className="space-y-3">
          {d.upcoming.map((a) => (
            <li key={a._id} className="card flex flex-wrap items-center gap-4 p-4">
              <Avatar src={a.counselor?.image} name={a.counselor?.name} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.counselor?.name}</p>
                <p className="text-sm text-slate-500">{a.counselor?.specialization} · {a.mode === 'online' ? 'Online' : 'In person'}</p>
              </div>
              <div className="text-right"><p className="font-semibold">{fmtDate(a.slotDate)}</p><p className="text-sm text-slate-500">{fmtTime(a.slotTime)}</p></div>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 rounded-xl bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">Need urgent help?</p>
        <p className="mt-1">If you are in danger or thinking about harming yourself, call 999 or go to the nearest emergency department. You can also call Kaan Pete Roi at 09612-119911.</p>
      </div>
    </>
  );
}
