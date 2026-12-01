import { Link } from 'react-router-dom';
import { Avatar, Stars } from './ui';
import { money } from '../utils/format';

export default function CounselorCard({ c }) {
  return (
    <Link to={`/counselors/${c._id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50">
        {c.image ? <img src={c.image} alt={c.name} className="h-full w-full object-cover" /> : <Avatar name={c.name} size={96} />}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center gap-2 text-xs">
          <span className={`h-2 w-2 rounded-full ${c.available ? 'bg-emerald-500' : 'bg-slate-300'}`} aria-hidden="true" />
          <span className={c.available ? 'text-emerald-700' : 'text-slate-500'}>{c.available ? 'Accepting requests' : 'Not available'}</span>
        </div>
        <p className="font-semibold text-slate-800 group-hover:text-brand-700">{c.name}</p>
        <p className="text-sm text-slate-500">{c.specialization}</p>
        <div className="mt-auto flex items-center justify-between pt-3 text-sm">
          <span className="text-slate-600">{c.experience} · {money(c.feesPerConsultation)}</span>
          {c.rating ? <span className="flex items-center gap-1"><Stars value={c.rating} size="text-sm" /><span className="text-xs text-slate-500">({c.reviews})</span></span> : <span className="text-xs text-slate-400">New</span>}
        </div>
      </div>
    </Link>
  );
}
