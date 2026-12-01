import { useEffect, useState } from 'react';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner } from '../../components/ui';
import { fmtDate } from '../../utils/format';

export default function PatientRecords() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/patient/record').then(({ data }) => setD(data)).catch(toastError); }, []);
  if (!d) return <Spinner />;
  return (
    <>
      <PageHeader title="My visit history" subtitle="Each session is recorded by your counselor. Clinical notes stay private; recommendations your counselor shares appear here." />
      {d.counselor && (
        <div className="card mb-6 flex items-center gap-4 p-4">
          <Avatar src={d.counselor.image} name={d.counselor.name} size={48} />
          <div><p className="text-xs text-slate-500">Your counselor</p><p className="font-semibold">{d.counselor.name}</p><p className="text-sm text-slate-500">{d.counselor.specialization}</p></div>
        </div>
      )}
      {d.visits.length === 0 ? <EmptyState title="No visits recorded yet" text="After your first session, your visit history appears here." /> : (
        <ol className="relative space-y-4 border-l-2 border-brand-100 pl-6">
          {d.visits.map((v) => (
            <li key={v._id} className="relative">
              <span className="absolute -left-[33px] top-4 h-4 w-4 rounded-full border-2 border-white bg-brand-500" />
              <div className="card p-4">
                <p className="font-semibold">{fmtDate(v.visitDate)}</p>
                <p className="text-sm text-slate-500">with {v.counselor}</p>
                {v.recommendations ? <div className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-900"><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-brand-700">Recommendations</p>{v.recommendations}</div>
                  : <p className="mt-2 text-sm text-slate-400">No recommendations shared for this visit.</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
