import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../../utils/api';
import CounselorCard from '../../components/CounselorCard';
import { roleHome } from '../../utils/format';

const steps = [
  { n: 1, t: 'Browse counselor profiles', d: 'Compare specialization, experience, fees and reviews from other patients.' },
  { n: 2, t: 'Request a time slot', d: 'Pick an open slot. Your request goes to the counselor and the center for approval.' },
  { n: 3, t: 'Attend your session', d: 'Meet in person or online. Message your counselor securely between sessions.' },
  { n: 4, t: 'Pay & give feedback', d: 'Pay by bKash, Nagad, Rocket or card, and rate your session to help us improve.' },
];
const roles = [
  { t: 'For patients', pts: ['Book and track appointments', 'Secure messages with your counselor', 'Payment history and receipts', 'Visit history and shared recommendations'] },
  { t: 'For counselors', pts: ['Approve or reject requests', 'Encrypted session notes per visit', 'Patient priority and risk tracking', 'Set your own working hours'] },
  { t: 'For administrators', pts: ['Approve, deny or reassign appointments', 'Manage counselors and patients', 'Verify payments, export to CSV', 'Analytics on demand and satisfaction'] },
];

export default function Home() {
  const [counselors, setCounselors] = useState([]);
  const { currentUser } = useSelector((s) => s.user);
  useEffect(() => { api.get('/counselors').then(({ data }) => setCounselors(data.counselors.slice(0, 4))).catch(() => {}); }, []);

  return (
    <>
      <section className="bg-gradient-to-b from-cream to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Mental Health Counseling Center</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-slate-800 md:text-5xl">A serene mind is just a conversation away.</h1>
            <p className="mt-4 text-lg text-slate-600">Welcome to your safe space. Find the right counselor, request a session in minutes, and keep everything about your care in one private place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/counselors" className="btn-primary px-6 py-3 text-base">Find a counselor</Link>
              {currentUser
                ? <Link to={roleHome(currentUser.roleName)} className="btn-secondary px-6 py-3 text-base">Go to my dashboard</Link>
                : <Link to="/sign-up" className="btn-secondary px-6 py-3 text-base">Create a free account</Link>}
            </div>
          </div>
          <div className="relative hidden md:block" aria-hidden="true">
            <div className="absolute -left-6 -top-6 h-40 w-40 rounded-full bg-brand-100" />
            <div className="absolute -bottom-8 right-6 h-28 w-28 rounded-full bg-amber-100" />
            <div className="card relative space-y-4 p-6">
              <div className="flex items-center gap-3"><span className="h-10 w-10 rounded-full bg-brand-100" /><div><p className="font-semibold">Session request approved</p><p className="text-sm text-slate-500">Tue · 10:00 AM with your counselor</p></div></div>
              <div className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">“Try the breathing exercise twice a day and keep your sleep diary. See you Tuesday!”</div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Mood this month</span><span className="font-semibold text-emerald-600">↑ improving</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center text-2xl font-bold">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n} className="card p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{s.n}</span>
              <p className="mt-3 font-semibold">{s.t}</p>
              <p className="mt-1 text-sm text-slate-500">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {counselors.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-6">
          <div className="mb-6 flex items-end justify-between">
            <div><h2 className="text-2xl font-bold">Meet our counselors</h2><p className="text-sm text-slate-500">Licensed professionals ready to listen.</p></div>
            <Link to="/counselors" className="text-sm font-semibold text-brand-700 hover:underline">See all →</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{counselors.map((c) => <CounselorCard key={c._id} c={c} />)}</div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center text-2xl font-bold">One platform for everyone at the center</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {roles.map((r) => (
            <div key={r.t} className="card p-6">
              <p className="text-lg font-semibold text-brand-700">{r.t}</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">{r.pts.map((p) => <li key={p} className="flex gap-2"><span className="text-brand-500">✓</span>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <div className="rounded-2xl bg-brand-700 px-6 py-10 text-center text-white md:px-12">
          <h2 className="text-2xl font-bold">Are you a mental health professional?</h2>
          <p className="mx-auto mt-2 max-w-xl text-brand-100">Join our team of counselors. Manage your schedule, patient records and communication in one place.</p>
          <Link to="/counselor-apply" className="btn mt-6 bg-white text-brand-700 hover:bg-brand-50">Apply as a counselor</Link>
        </div>
      </section>
    </>
  );
}
