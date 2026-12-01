import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner, StatusBadge } from '../../components/ui';
import { fmtDate } from '../../utils/format';

export default function CounselorPatients() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/counselor/patients').then(({ data }) => setList(data.patients)).catch(toastError); }, []);
  if (!list) return <Spinner />;
  const shown = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Patient records" subtitle="Sorted by priority (1 = most urgent)." actions={<input className="input w-64" placeholder="Search patients" aria-label="Search patients" value={q} onChange={(e) => setQ(e.target.value)} />} />
      {shown.length === 0 ? <EmptyState title="No patients yet" text="Patients appear here once they request an appointment with you or are assigned to you." /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className="table-th">Patient</th><th className="table-th">Priority</th><th className="table-th">Risk</th><th className="table-th">Visits</th><th className="table-th">Last visit</th><th className="table-th">Concern</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="table-td"><Link to={`/counselor/patients/${p._id}`} className="flex items-center gap-3 font-medium hover:text-brand-700"><Avatar src={p.image} name={p.name} size={32} />{p.name}</Link></td>
                  <td className="table-td"><span className={`chip ${p.priority <= 2 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'}`}>P{p.priority}</span></td>
                  <td className="table-td"><StatusBadge status={p.riskLevel} /></td>
                  <td className="table-td">{p.visits}</td>
                  <td className="table-td">{p.lastVisit ? fmtDate(p.lastVisit) : '—'}</td>
                  <td className="table-td max-w-xs truncate text-slate-500">{p.currentConcerns || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
