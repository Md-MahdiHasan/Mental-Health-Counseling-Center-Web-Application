import { useEffect, useState } from 'react';
import api, { toastError } from '../../utils/api';
import { EmptyState, PageHeader, Spinner, Stars } from '../../components/ui';
import { fmtDate } from '../../utils/format';

export default function CounselorFeedback() {
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/counselor/feedback').then(({ data }) => setList(data.feedback)).catch(toastError); }, []);
  if (!list) return <Spinner />;
  const avg = list.length ? (list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1) : null;
  return (
    <>
      <PageHeader title="Feedback from patients" subtitle={avg ? `Average ${avg} from ${list.length} review(s)` : 'No reviews yet'} />
      {list.length === 0 ? <EmptyState title="No feedback yet" text="Patients can rate a session after you mark it completed." /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((f) => (
            <li key={f._id} className="card p-5">
              <div className="flex items-center justify-between"><Stars value={f.rating} /><span className="text-xs text-slate-400">{fmtDate(f.createdAt)}</span></div>
              <p className="mt-2 text-sm text-slate-700">{f.comments || <span className="text-slate-400">No comment</span>}</p>
              <p className="mt-2 text-xs text-slate-500">{f.patient?.name} · session on {fmtDate(f.appointment?.slotDate)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
