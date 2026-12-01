import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import CounselorCard from '../../components/CounselorCard';
import { EmptyState, Spinner } from '../../components/ui';

export default function Counselors() {
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState([]);
  const [specs, setSpecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');
  const filters = {
    search: params.get('search') || '', specialization: params.get('specialization') || '',
    gender: params.get('gender') || '', available: params.get('available') || '', maxFee: params.get('maxFee') || '',
  };
  const setFilter = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };

  useEffect(() => { api.get('/counselors/specializations').then(({ data }) => setSpecs(data.specializations)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    api.get('/counselors', { params: filters }).then(({ data }) => setList(data.counselors)).catch(toastError).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);
  useEffect(() => {
    const t = setTimeout(() => search !== filters.search && setFilter('search', search), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Find a counselor</h1>
      <p className="mt-1 text-slate-500">Search by name or concern, then pick a time that suits you.</p>
      <div className="card mt-6 grid gap-3 p-4 md:grid-cols-5">
        <label className="md:col-span-2"><span className="sr-only">Search</span>
          <input className="input" placeholder="Search name or concern (e.g. anxiety)" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label><span className="sr-only">Specialization</span>
          <select className="input" value={filters.specialization} onChange={(e) => setFilter('specialization', e.target.value)}>
            <option value="">All specializations</option>{specs.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Gender</span>
          <select className="input" value={filters.gender} onChange={(e) => setFilter('gender', e.target.value)}>
            <option value="">Any gender</option><option>Female</option><option>Male</option><option>Other</option>
          </select>
        </label>
        <label><span className="sr-only">Maximum fee</span>
          <select className="input" value={filters.maxFee} onChange={(e) => setFilter('maxFee', e.target.value)}>
            <option value="">Any fee</option><option value="1000">Up to ৳1,000</option><option value="1500">Up to ৳1,500</option><option value="2000">Up to ৳2,000</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm md:col-span-5">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={filters.available === 'true'} onChange={(e) => setFilter('available', e.target.checked ? 'true' : '')} />
          Only show counselors accepting requests
        </label>
      </div>
      <div className="mt-6">
        {loading ? <Spinner /> : list.length === 0
          ? <EmptyState title="No counselors match" text="Try clearing some filters." action={<button type="button" className="btn-secondary" onClick={() => { setSearch(''); setParams({}); }}>Clear filters</button>} />
          : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{list.map((c) => <CounselorCard key={c._id} c={c} />)}</div>}
      </div>
    </div>
  );
}
