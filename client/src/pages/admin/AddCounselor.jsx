import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import CounselorForm from '../../components/CounselorForm';
import { PageHeader } from '../../components/ui';

export default function AddCounselor() {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (fd) => {
    setBusy(true);
    try { const { data } = await api.post('/admin/counselors', fd); toast.success(data.message); navigate('/admin/counselors'); } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  return (
    <>
      <Link to="/admin/counselors" className="text-sm text-brand-700 hover:underline">← Counselors</Link>
      <PageHeader title="Register a counselor" subtitle="Counselors added by an administrator are approved immediately and can sign in with these credentials." />
      <div className="card p-6"><CounselorForm onSubmit={submit} busy={busy} submitLabel="Add counselor" showSchedule /></div>
    </>
  );
}
