import { useEffect, useState } from 'react';
import api, { toastError } from '../../utils/api';
import { EmptyState, PageHeader, Spinner, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, money } from '../../utils/format';

export default function PatientPayments() {
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/patient/payments').then(({ data }) => setList(data.payments)).catch(toastError); }, []);
  if (!list) return <Spinner />;
  const total = list.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  return (
    <>
      <PageHeader title="Payment history" subtitle={`Total paid: ${money(total)}`} />
      {list.length === 0 ? <EmptyState title="No payments yet" text="Payments appear here after you pay for an approved session." /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className="table-th">Date</th><th className="table-th">Session</th><th className="table-th">Counselor</th><th className="table-th">Method</th><th className="table-th">Transaction</th><th className="table-th">Amount</th><th className="table-th">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p._id}>
                  <td className="table-td">{fmtDate(p.createdAt)}</td>
                  <td className="table-td">{p.appointment ? `${fmtDate(p.appointment.slotDate)} ${fmtTime(p.appointment.slotTime)}` : '—'}</td>
                  <td className="table-td">{p.counselor?.name || '—'}</td>
                  <td className="table-td capitalize">{p.method}{p.accountLast4 && <span className="text-slate-400"> ••{p.accountLast4}</span>}</td>
                  <td className="table-td font-mono text-xs">{p.transactionId}</td>
                  <td className="table-td font-semibold">{money(p.amount)}</td>
                  <td className="table-td"><StatusBadge status={p.status} />{p.note && <p className="mt-1 text-xs text-slate-400">{p.note}</p>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
