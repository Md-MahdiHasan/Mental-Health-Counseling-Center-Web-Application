import { useEffect, useRef } from 'react';

export function Avatar({ src, name = '', size = 40, className = '' }) {
  const initials = name.replace(/^(Dr\.?\s+)/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const palette = ['bg-brand-100 text-brand-700', 'bg-amber-100 text-amber-700', 'bg-sky-100 text-sky-700', 'bg-rose-100 text-rose-700', 'bg-violet-100 text-violet-700'];
  const color = palette[(name.charCodeAt(0) || 0) % palette.length];
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (src) return <img src={src} alt={name} style={style} className={`shrink-0 rounded-full object-cover ${className}`} />;
  return (
    <span aria-hidden="true" style={style} className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${color} ${className}`}>
      {initials || '?'}
    </span>
  );
}

const STATUS = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-sky-100 text-sky-800',
  rejected: 'bg-rose-100 text-rose-800',
  cancelled: 'bg-slate-200 text-slate-700',
  paid: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-rose-100 text-rose-800',
  refunded: 'bg-violet-100 text-violet-800',
  low: 'bg-emerald-100 text-emerald-800',
  moderate: 'bg-amber-100 text-amber-800',
  high: 'bg-rose-100 text-rose-800',
};
export const StatusBadge = ({ status }) => (
  <span className={`chip capitalize ${STATUS[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>
);

export const Spinner = ({ label = 'Loading…' }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-slate-500">
    <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
    <span className="text-sm">{label}</span>
  </div>
);

export const EmptyState = ({ title, text, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <svg className="mb-3 h-10 w-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 7h18M3 12h18M3 17h10" strokeLinecap="round" /></svg>
    <p className="font-semibold text-slate-700">{title}</p>
    {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ label, value, hint, accent = 'brand' }) => {
  const accents = { brand: 'text-brand-700 bg-brand-50', amber: 'text-amber-700 bg-amber-50', sky: 'text-sky-700 bg-sky-50', rose: 'text-rose-700 bg-rose-50', violet: 'text-violet-700 bg-violet-50' };
  return (
    <div className="card p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 inline-block rounded-lg px-2 text-3xl font-bold ${accents[accent]}`}>{value}</p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
};

export function Stars({ value = 0, size = 'text-base' }) {
  return (
    <span className={`${size} text-amber-400`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden="true">{i <= Math.round(value) ? '★' : '☆'}</span>)}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1 text-3xl">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`}
          onClick={() => onChange(i)} className={i <= value ? 'text-amber-400' : 'text-slate-300 hover:text-amber-200'}>★</button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input,textarea,select,button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`card max-h-[90vh] w-full overflow-y-auto ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
          <button type="button" onClick={onClose} className="btn-ghost btn-sm" aria-label="Close">✕</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} type="button" onClick={() => onChange(t.value)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${value === t.value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 text-xs text-slate-400">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// Minimal bar chart (no chart library needed)
export function BarChart({ data, labelKey, valueKey, height = 160 }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  return (
    <div className="flex items-end gap-3" style={{ height }} role="img" aria-label={data.map((d) => `${d[labelKey]}: ${d[valueKey]}`).join(', ')}>
      {data.map((d) => (
        <div key={d[labelKey]} className="flex flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-semibold text-slate-600">{d[valueKey]}</span>
          <div className="w-full max-w-[44px] rounded-t-md bg-brand-500" style={{ height: `${(d[valueKey] / max) * (height - 40)}px`, minHeight: 2 }} />
          <span className="text-[11px] text-slate-500">{d[labelKey]}</span>
        </div>
      ))}
    </div>
  );
}

export const Logo = ({ light = false }) => (
  <span className="flex items-center gap-2">
    <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#267a70" /><path d="M32 48s-14-8.5-14-19a8 8 0 0 1 14-5.3A8 8 0 0 1 46 29c0 10.5-14 19-14 19z" fill="#fffbeb" /></svg>
    <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-800'}`}>Serenade<span className="text-brand-600">Space</span></span>
  </span>
);
