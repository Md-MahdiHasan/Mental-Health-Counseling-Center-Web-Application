import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, Field, PageHeader, Spinner } from '../../components/ui';
import { fmtDate } from '../../utils/format';

const blank = { name: '', username: '', email: '', password: '', contactNo: '', qualifications: '' };

export default function AdminAdmins() {
  const [list, setList] = useState(null);
  const [f, setF] = useState(blank);
  const load = () => api.get('/admin/admins').then(({ data }) => setList(data.admins)).catch(toastError);
  useEffect(() => { load(); }, []);
  const submit = async (e) => {
    e.preventDefault();
    try { const { data } = await api.post('/admin/admins', f); toast.success(data.message); setF(blank); load(); } catch (err) { toastError(err); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <PageHeader title="Administrators" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          {!list ? <Spinner /> : (
            <ul className="divide-y divide-slate-100">
              {list.map((a) => <li key={a._id} className="flex items-center gap-3 py-3"><Avatar src={a.image} name={a.name} size={36} /><div className="flex-1"><p className="font-medium">{a.name}</p><p className="text-xs text-slate-500">{a.email}</p></div><span className="text-xs text-slate-400">since {fmtDate(a.createdAt)}</span></li>)}
            </ul>
          )}
        </div>
        <form onSubmit={submit} className="card space-y-3 p-5">
          <h2 className="font-semibold">Add an administrator</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
            <Field label="Username"><input className="input" required value={f.username} onChange={set('username')} /></Field>
            <Field label="Email"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
            <Field label="Temporary password"><input className="input" type="password" autoComplete="new-password" required value={f.password} onChange={set('password')} /></Field>
            <Field label="Contact number"><input className="input" value={f.contactNo} onChange={set('contactNo')} /></Field>
            <Field label="Qualifications"><input className="input" value={f.qualifications} onChange={set('qualifications')} /></Field>
          </div>
          <button className="btn-primary">Create administrator</button>
        </form>
      </div>
    </>
  );
}
