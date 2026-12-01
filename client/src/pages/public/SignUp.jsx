import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg } from '../../utils/api';
import { Field } from '../../components/ui';

const HELP_AREAS = [
  ['selfCare', 'Self-care & daily routine'], ['relationship', 'Relationships & family'], ['socialActivity', 'Social life & loneliness'],
  ['professional', 'Work, career or studies'], ['groupActivity', 'Interested in group sessions'],
];
const initial = {
  name: '', username: '', email: '', password: '', confirm: '', age: '', gender: '', contactNo: '', emergencyNo: '', address: '',
  occupation: '', maritalStatus: '', educationMedium: '', upbringingPlace: '', extracurriculars: '',
  currentConcerns: '', receivedMentalHealthServices: false, takingPsychiatricMedication: false,
  selfCare: false, relationship: false, socialActivity: false, professional: false, groupActivity: false, consent: false,
};

export default function SignUp() {
  const [step, setStep] = useState(1);
  const [f, setF] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const next = (e) => {
    e.preventDefault(); setError('');
    if (step === 1) {
      if (f.password !== f.confirm) return setError('Passwords do not match');
      if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.password)) return setError('Password must be at least 8 characters and include a letter and a number');
    }
    setStep(step + 1);
  };
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!f.consent) return setError('Please accept the privacy notice to continue');
    setBusy(true);
    try {
      const { confirm, consent, ...payload } = f;
      const { data } = await api.post('/auth/signup', { ...payload, age: Number(f.age) });
      toast.success(data.message); navigate('/sign-in');
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Create your patient account</h1>
        <p className="mt-1 text-sm text-slate-500">Step {step} of 3 · {['Account details', 'About you', 'How can we help?'][step - 1]}</p>
        <div className="mt-3 flex gap-1" aria-hidden="true">{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-brand-500' : 'bg-slate-200'}`} />)}</div>

        {step === 1 && (
          <form onSubmit={next} className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2"><input className="input" required value={f.name} onChange={set('name')} /></Field>
            <Field label="Username"><input className="input" required autoComplete="username" value={f.username} onChange={set('username')} /></Field>
            <Field label="Email"><input className="input" type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></Field>
            <Field label="Password" hint="8+ characters, with a letter and a number"><input className="input" type="password" required autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
            <Field label="Confirm password"><input className="input" type="password" required autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></Field>
            <Field label="Age"><input className="input" type="number" min="10" max="110" required value={f.age} onChange={set('age')} /></Field>
            <Field label="Gender"><select className="input" required value={f.gender} onChange={set('gender')}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></Field>
            <Field label="Contact number"><input className="input" type="tel" required value={f.contactNo} onChange={set('contactNo')} /></Field>
            <Field label="Emergency contact number"><input className="input" type="tel" value={f.emergencyNo} onChange={set('emergencyNo')} /></Field>
            {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2">{error}</p>}
            <div className="flex items-center justify-between sm:col-span-2">
              <Link to="/sign-in" className="text-sm text-brand-700 hover:underline">I already have an account</Link>
              <button className="btn-primary">Continue</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={next} className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Occupation"><input className="input" value={f.occupation} onChange={set('occupation')} /></Field>
            <Field label="Marital status"><select className="input" value={f.maritalStatus} onChange={set('maritalStatus')}><option value="">Select</option><option>Unmarried</option><option>Married</option><option>Divorced</option><option>Widowed</option></select></Field>
            <Field label="Address" className="sm:col-span-2"><input className="input" value={f.address} onChange={set('address')} /></Field>
            <Field label="Medium of education"><select className="input" value={f.educationMedium} onChange={set('educationMedium')}><option value="">Select</option><option>Bangla</option><option>English</option><option>English version</option><option>Madrasa</option><option>Other</option></select></Field>
            <Field label="Where were you raised?"><input className="input" value={f.upbringingPlace} onChange={set('upbringingPlace')} /></Field>
            <Field label="Hobbies / extracurricular activities" className="sm:col-span-2"><input className="input" value={f.extracurriculars} onChange={set('extracurriculars')} /></Field>
            <div className="flex justify-between sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setStep(1)}>Back</button><button className="btn-primary">Continue</button></div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="What brings you here? (current concerns)"><textarea className="input" rows={3} value={f.currentConcerns} onChange={set('currentConcerns')} /></Field>
            <fieldset>
              <legend className="label">I would like help with</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {HELP_AREAS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f[k]} onChange={set(k)} />{l}</label>)}
              </div>
            </fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.receivedMentalHealthServices} onChange={set('receivedMentalHealthServices')} />I have received mental health services before</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.takingPsychiatricMedication} onChange={set('takingPsychiatricMedication')} />I am currently taking psychiatric medication</label>
            <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={f.consent} onChange={set('consent')} />I understand my information is kept confidential and shared only with my counselor and the center's administrators as needed for my care.</label>
            {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <div className="flex justify-between"><button type="button" className="btn-secondary" onClick={() => setStep(2)}>Back</button><button className="btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}
