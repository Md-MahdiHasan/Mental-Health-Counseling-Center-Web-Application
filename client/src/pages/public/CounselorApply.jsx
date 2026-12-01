import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import CounselorForm from '../../components/CounselorForm';

export default function CounselorApply() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const submit = async (fd) => {
    setBusy(true);
    try { const { data } = await api.post('/auth/counselor-apply', fd); setDone(data.message); } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Apply as a counselor</h1>
        <p className="mt-1 text-sm text-slate-500">Your profile becomes visible to patients once an administrator approves your application.</p>
        <div className="mt-6">
          {done ? (
            <div className="rounded-lg bg-emerald-50 p-6 text-emerald-800"><p className="font-semibold">{done}</p><p className="mt-1 text-sm">You'll be able to sign in after approval.</p><Link to="/" className="btn-primary mt-4">Back home</Link></div>
          ) : <CounselorForm onSubmit={submit} busy={busy} submitLabel="Submit application" />}
        </div>
      </div>
    </div>
  );
}
