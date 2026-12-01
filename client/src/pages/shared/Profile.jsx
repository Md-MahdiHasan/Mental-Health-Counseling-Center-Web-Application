import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { updateUserSuccess, signOut } from '../../redux/user/userSlice';
import { Avatar, Field, PageHeader } from '../../components/ui';

const FIELDS = {
  patient: [['name', 'Full name'], ['username', 'Username'], ['email', 'Email', 'email'], ['age', 'Age', 'number'], ['gender', 'Gender'], ['contactNo', 'Contact number'],
    ['emergencyNo', 'Emergency contact'], ['occupation', 'Occupation'], ['maritalStatus', 'Marital status'], ['address', 'Address'], ['currentConcerns', 'Current concerns', 'textarea']],
  counselor: [['name', 'Full name'], ['username', 'Username'], ['email', 'Email', 'email'], ['age', 'Age', 'number'], ['gender', 'Gender'], ['specialization', 'Specialization'],
    ['degree', 'Degree'], ['experience', 'Experience'], ['feesPerConsultation', 'Fee (BDT)', 'number'], ['contactNo', 'Contact number'], ['emergencyNo', 'Emergency contact'], ['address', 'Address'], ['about', 'About', 'textarea']],
  admin: [['name', 'Full name'], ['username', 'Username'], ['email', 'Email', 'email'], ['dob', 'Date of birth', 'date'], ['contactNo', 'Contact number'],
    ['emergencyNo', 'Emergency contact'], ['qualifications', 'Qualifications'], ['degree', 'Degree'], ['address', 'Address']],
};

export default function Profile() {
  const { currentUser } = useSelector((s) => s.user);
  const role = currentUser.roleName;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [f, setF] = useState(() => Object.fromEntries(FIELDS[role].map(([k]) => [k, currentUser[k] ?? ''])));
  const [image, setImage] = useState(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, v));
    if (image) fd.append('image', image);
    try { const { data } = await api.put('/account', fd); dispatch(updateUserSuccess(data.user)); setImage(null); toast.success(data.message); } catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const changePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    try { const { data } = await api.put('/account/password', pw); toast.success(data.message); setPw({ currentPassword: '', newPassword: '', confirm: '' }); } catch (err) { toastError(err); }
  };
  const toggle2fa = async () => {
    try { const { data } = await api.put('/account/2fa', { enabled: !currentUser.twoFactorEnabled }); dispatch(updateUserSuccess(data.user)); toast.success(data.message); } catch (err) { toastError(err); }
  };
  const del = async () => {
    if (!window.confirm('Delete your account and all your data permanently? This cannot be undone.')) return;
    try { await api.delete('/account'); dispatch(signOut()); toast.success('Your account was deleted'); navigate('/'); } catch (err) { toastError(err); }
  };

  return (
    <>
      <PageHeader title="Profile & security" />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={save} className="card space-y-4 p-6 lg:col-span-2">
          <div className="flex items-center gap-4">
            {image ? <img src={URL.createObjectURL(image)} alt="Preview" className="h-20 w-20 rounded-full object-cover" /> : <Avatar src={currentUser.image} name={currentUser.name} size={80} />}
            <label className="btn-secondary cursor-pointer">Change photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => setImage(e.target.files[0])} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS[role].map(([k, label, type]) => (
              <Field key={k} label={label} className={type === 'textarea' ? 'sm:col-span-2' : ''}>
                {type === 'textarea' ? <textarea className="input" rows={3} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                  : <input className="input" type={type || 'text'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
              </Field>
            ))}
          </div>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </form>
        <div className="space-y-6">
          <form onSubmit={changePw} className="card space-y-3 p-6">
            <h2 className="font-semibold">Change password</h2>
            <Field label="Current password"><input className="input" type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
            <Field label="New password"><input className="input" type="password" autoComplete="new-password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
            <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
            <button className="btn-secondary w-full">Update password</button>
          </form>
          <div className="card p-6">
            <h2 className="font-semibold">Two-factor authentication</h2>
            <p className="mt-1 text-sm text-slate-500">When on, we email you a 6-digit code each time you sign in.</p>
            <button type="button" onClick={toggle2fa} className={`mt-3 w-full ${currentUser.twoFactorEnabled ? 'btn-secondary' : 'btn-primary'}`}>
              {currentUser.twoFactorEnabled ? 'Turn off 2FA' : 'Turn on 2FA'}
            </button>
          </div>
          {role === 'patient' && (
            <div className="card border-rose-200 p-6">
              <h2 className="font-semibold text-rose-700">Delete account</h2>
              <p className="mt-1 text-sm text-slate-500">Permanently removes your profile, appointments, messages and records.</p>
              <button type="button" onClick={del} className="btn-danger mt-3 w-full">Delete my account</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
