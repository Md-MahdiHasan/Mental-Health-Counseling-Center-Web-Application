import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { EmptyState, PageHeader, Spinner, StatCard, StatusBadge } from '../../components/ui';
import { fmtDate, money } from '../../utils/format';

export default function AdminPayments() {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState({ status: '', method: '' });
  const load = () => api.get('/admin/payments', { params: filter }).then(({ data }) => setList(data.payments)).catch(toastError);
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filter]);
  const update = async (p, status) => {
    if (status === 'refunded' && !window.confirm(`Mark ${p.transactionId} as refunded?`)) return;
    try { const { data } = await api.patch(`/admin/payments/${p._id}`, { status }); toast.success(data.message); load(); } catch (e) { toastError(e); }
  };
  if (!list) return <Spinner />;
  const sum = (s) => list.filter((p) => p.status === s).reduce((x, p) => x + p.amount, 0);
  return (
    <>
      <PageHeader title="Payments" subtitle="Verify mobile wallet payments and monitor revenue." actions={<a href="/api/admin/export/payments" className="btn-secondary">Export CSV</a>} />
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Collected (shown)" value={money(sum('paid'))} />
        <StatCard label="Waiting for verification" value={list.filter((p) => p.status === 'pending').length} accent="amber" />
        <StatCard label="Refunded (shown)" value={money(sum('refunded'))} accent="violet" />
      </div>
      <div className="card mb-4 flex flex-wrap gap-3 p-4">
        <label><span className="label">Status</span><select className="input" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}><option value="">All</option>{['pending', 'paid', 'failed', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></label>
        <label><span className="label">Method</span><select className="input" value={filter.method} onChange={(e) => setFilter({ ...filter, method: e.target.value })}><option value="">All</option>{['bkash', 'nagad', 'rocket', 'card'].map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      {list.length === 0 ? <EmptyState title="No payments" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className="table-th">Date</th><th className="table-th">Patient</th><th className="table-th">Counselor</th><th className="table-th">Method</th><th className="table-th">Transaction ID</th><th className="table-th">Amount</th><th className="table-th">Status</th><th className="table-th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p._id}>
                  <td className="table-td">{fmtDate(p.createdAt)}</td>
                  <td className="table-td">{p.patient?.name}</td>
                  <td className="table-td">{p.counselor?.name}</td>
                  <td className="table-td capitalize">{p.method} <span className="text-slate-400">••{p.accountLast4}</span></td>
                  <td className="table-td font-mono text-xs">{p.transactionId}</td>
                  <td className="table-td font-semibold">{money(p.amount)}</td>
                  <td className="table-td"><StatusBadge status={p.status} />{p.note && <p className="mt-1 max-w-[180px] text-xs text-slate-400">{p.note}</p>}</td>
                  <td className="table-td"><div className="flex justify-end gap-1">
                    {p.status === 'pending' && <><button type="button" className="btn-primary btn-sm" onClick={() => update(p, 'paid')}>Verify</button><button type="button" className="btn-secondary btn-sm" onClick={() => update(p, 'failed')}>Reject</button></>}
                    {p.status === 'paid' && <button type="button" className="btn-ghost btn-sm" onClick={() => update(p, 'refunded')}>Refund</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
