import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Field } from '../../components/ui';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const request = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.devCode) toast.info(`Development mode: your code is ${data.devCode}`, { autoClose: 15000 });
      setStep(2);
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const reset = async (e) => {
    e.preventDefault();
    if (pw !== pw2) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/reset-password', { email, code, newPassword: pw });
      toast.success(data.message); navigate('/sign-in');
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Reset your password</h1>
        {step === 1 ? (
          <form onSubmit={request} className="mt-6 space-y-4">
            <p className="text-sm text-slate-500">Enter your account email and we'll send you a 6-digit reset code.</p>
            <Field label="Email"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset code'}</button>
          </form>
        ) : (
          <form onSubmit={reset} className="mt-6 space-y-4">
            <p className="text-sm text-slate-500">Check <strong>{email}</strong> for your code. It expires in 10 minutes.</p>
            <Field label="Reset code"><input className="input tracking-widest" inputMode="numeric" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
            <Field label="New password" hint="At least 8 characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</button>
            <button type="button" className="btn-ghost w-full" onClick={() => setStep(1)}>Use a different email</button>
          </form>
        )}
        <p className="mt-4 text-center text-sm"><Link to="/sign-in" className="text-brand-700 hover:underline">Back to sign in</Link></p>
      </div>
    </div>
  );
}
