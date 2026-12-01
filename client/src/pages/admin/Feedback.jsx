import { useEffect, useState } from 'react';
import api, { toastError } from '../../utils/api';
import { EmptyState, PageHeader, Spinner, Stars, Tabs } from '../../components/ui';
import { fmtDate } from '../../utils/format';

export default function AdminFeedback() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('session');
  useEffect(() => { api.get('/admin/feedback').then(({ data }) => setList(data.feedback)).catch(toastError); }, []);
  if (!list) return <Spinner />;
  const shown = list.filter((f) => f.type === tab);
  return (
    <>
      <PageHeader title="Feedback" subtitle="Patient satisfaction and counselor notes about patients." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'session', label: 'Patients → counselors', count: list.filter((f) => f.type === 'session').length }, { value: 'patient', label: 'Counselors → patients', count: list.filter((f) => f.type === 'patient').length }]} />
      {shown.length === 0 ? <EmptyState title="No feedback yet" /> : (
        <ul className="space-y-3">
          {shown.map((f) => (
            <li key={f._id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{tab === 'session' ? `${f.patient?.name} → ${f.counselor?.name}` : `${f.counselor?.name} about ${f.patient?.name}`}</p>
                <div className="flex items-center gap-3">{f.rating && <Stars value={f.rating} size="text-sm" />}<span className="text-xs text-slate-400">{fmtDate(f.createdAt)}</span></div>
              </div>
              <p className="mt-2 text-sm text-slate-600">{f.comments || <span className="text-slate-400">No comment</span>}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
