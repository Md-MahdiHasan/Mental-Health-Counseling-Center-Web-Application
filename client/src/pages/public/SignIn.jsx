import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg } from '../../utils/api';
import { signInStart, signInSuccess, signInFailure } from '../../redux/user/userSlice';
import { Field } from '../../components/ui';
import { roleHome } from '../../utils/format';

export default function SignIn() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [twoFA, setTwoFA] = useState(null);
  const [code, setCode] = useState('');
  const { loading, error } = useSelector((s) => s.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const finish = (user) => {
    dispatch(signInSuccess(user));
    toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    const from = location.state?.from;
    navigate(from && (from.startsWith(`/${user.roleName}`) || from.startsWith('/counselors')) ? from : roleHome(user.roleName));
  };

  const submit = async (e) => {
    e.preventDefault();
    dispatch(signInStart());
    try {
      const { data } = await api.post('/auth/signin', form, { skipAuthRedirect: true });
      if (data.twoFactorRequired) {
        dispatch(signInFailure(null));
        setTwoFA(data);
        if (data.devCode) toast.info(`Development mode: your code is ${data.devCode}`, { autoClose: 15000 });
        return;
      }
      finish(data.user);
    } catch (err) { dispatch(signInFailure(errMsg(err))); }
  };

  const verify = async (e) => {
    e.preventDefault();
    dispatch(signInStart());
    try {
      const { data } = await api.post('/auth/verify-2fa', { tempToken: twoFA.tempToken, code }, { skipAuthRedirect: true });
      finish(data.user);
    } catch (err) { dispatch(signInFailure(errMsg(err))); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8">
        {!twoFA ? (
          <>
            <h1 className="text-2xl font-bold">Sign in</h1>
            <p className="mt-1 text-sm text-slate-500">One sign-in for patients, counselors and administrators.</p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <Field label="Email"><input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label="Password"><input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              <button className="btn-primary w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
            </form>
            <div className="mt-4 flex justify-between text-sm">
              <Link to="/forgot-password" className="text-brand-700 hover:underline">Forgot password?</Link>
              <Link to="/sign-up" className="text-brand-700 hover:underline">Create an account</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Two-factor verification</h1>
            <p className="mt-1 text-sm text-slate-500">{twoFA.message}</p>
            <form onSubmit={verify} className="mt-6 space-y-4">
              <Field label="6-digit code"><input className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              <button className="btn-primary w-full" disabled={loading || code.length !== 6}>{loading ? 'Verifying…' : 'Verify and sign in'}</button>
              <button type="button" className="btn-ghost w-full" onClick={() => { setTwoFA(null); setCode(''); }}>Back</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
