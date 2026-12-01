import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Avatar, Field, Modal, Spinner, StatusBadge, Tabs } from '../../components/ui';
import { fmtDate, fmtTime, toYMD } from '../../utils/format';

const blankNote = { visitDate: toYMD(new Date()), moodScore: 5, condition: '', notes: '', recommendations: '', sharedWithPatient: false, appointmentId: '' };

export default function PatientDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('notes');
  const [rec, setRec] = useState(null);
  const [noteForm, setNoteForm] = useState(null); // { ...fields, _id? }
  const [fb, setFb] = useState('');

  const load = () => api.get(`/counselor/patients/${id}`).then(({ data }) => {
    setD(data);
    setRec({ priority: data.record?.priority ?? 3, riskLevel: data.record?.riskLevel ?? 'low', medicalHistory: data.record?.medicalHistory ?? '', currentCondition: data.record?.currentCondition ?? '' });
  }).catch(toastError);
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);
  useEffect(() => {
    const apptId = params.get('note');
    if (apptId && d) {
      const a = d.appointments.find((x) => x._id === apptId);
      setNoteForm({ ...blankNote, appointmentId: apptId, visitDate: a?.slotDate || blankNote.visitDate });
      setParams({}, { replace: true });
    }
  }, [params, d, setParams]);

  const saveRecord = async (e) => {
    e.preventDefault();
    try { const { data } = await api.put(`/counselor/patients/${id}/record`, rec); toast.success(data.message); load(); } catch (err) { toastError(err); }
  };
  const saveNote = async (e) => {
    e.preventDefault();
    try {
      const { _id, ...body } = noteForm;
      const { data } = _id ? await api.put(`/counselor/notes/${_id}`, body) : await api.post(`/counselor/patients/${id}/notes`, body);
      toast.success(data.message); setNoteForm(null); load();
    } catch (err) { toastError(err); }
  };
  const saveFb = async (e) => {
    e.preventDefault();
    try { const { data } = await api.post(`/counselor/patients/${id}/feedback`, { comments: fb }); toast.success(data.message); setFb(''); load(); } catch (err) { toastError(err); }
  };

  if (!d) return <Spinner />;
  const p = d.patient;
  const helpAreas = [['selfCare', 'Self-care'], ['relationship', 'Relationships'], ['socialActivity', 'Social'], ['professional', 'Work/studies'], ['groupActivity', 'Group sessions']].filter(([k]) => p[k]).map(([, l]) => l);
  const set = (k) => (e) => setNoteForm({ ...noteForm, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <Link to="/counselor/patients" className="text-sm text-brand-700 hover:underline">← All patients</Link>
      <div className="mt-3 grid gap-6 lg:grid-cols-3">
        <aside className="space-y-6">
          <div className="card p-6 text-center">
            <Avatar src={p.image} name={p.name} size={88} className="mx-auto" />
            <h1 className="mt-3 text-xl font-bold">{p.name}</h1>
            <p className="text-sm text-slate-500">{p.age} · {p.gender}{p.occupation ? ` · ${p.occupation}` : ''}</p>
            <div className="mt-2 flex justify-center gap-2"><span className="chip bg-slate-100">Priority {d.record?.priority ?? 3}</span>{d.record && <StatusBadge status={d.record.riskLevel} />}</div>
            <Link to={`/counselor/messages?with=${p._id}`} className="btn-secondary btn-sm mt-4">Message</Link>
          </div>
          <div className="card p-6 text-sm">
            <h2 className="mb-3 font-semibold">Intake information</h2>
            <dl className="space-y-2">
              {[['Contact', p.contactNo], ['Emergency', p.emergencyNo], ['Marital status', p.maritalStatus], ['Address', p.address], ['Education', p.educationMedium], ['Raised in', p.upbringingPlace], ['Hobbies', p.extracurriculars]]
                .map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right">{v || '—'}</dd></div>)}
            </dl>
            <p className="mt-4 text-slate-500">Current concerns</p><p>{p.currentConcerns || '—'}</p>
            {helpAreas.length > 0 && <p className="mt-3 text-slate-500">Wants help with: <span className="text-slate-700">{helpAreas.join(', ')}</span></p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {p.receivedMentalHealthServices && <span className="chip bg-sky-50 text-sky-700">Prior services</span>}
              {p.takingPsychiatricMedication && <span className="chip bg-amber-50 text-amber-700">On medication</span>}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-2">
          <Tabs value={tab} onChange={setTab} tabs={[
            { value: 'notes', label: 'Session notes', count: d.notes.length },
            { value: 'record', label: 'Clinical record' },
            { value: 'appointments', label: 'Appointments', count: d.appointments.length },
            { value: 'feedback', label: 'Counselor feedback', count: d.feedback.length },
          ]} />

          {tab === 'notes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between"><p className="text-sm text-slate-500">Encrypted in the database. Only counselors can read these.</p><button type="button" className="btn-primary btn-sm" onClick={() => setNoteForm({ ...blankNote })}>+ New session note</button></div>
              {d.notes.length === 0 && <p className="card p-6 text-center text-sm text-slate-500">No session notes yet.</p>}
              {d.notes.map((n) => (
                <article key={n._id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-semibold">{fmtDate(n.visitDate)}</p><p className="text-xs text-slate-500">by {n.counselor?.name}</p></div>
                    <div className="flex items-center gap-2">
                      <span className="chip bg-brand-50 text-brand-700">Mood {n.moodScore}/10</span>
                      {n.sharedWithPatient && <span className="chip bg-sky-50 text-sky-700">Shared</span>}
                      <button type="button" className="btn-ghost btn-sm" onClick={() => setNoteForm({ ...n, visitDate: toYMD(new Date(n.visitDate)), appointmentId: n.appointment || '' })}>Edit</button>
                    </div>
                  </div>
                  {n.condition && <div className="mt-3"><p className="text-xs font-semibold uppercase text-slate-400">Condition</p><p className="whitespace-pre-wrap text-sm">{n.condition}</p></div>}
                  {n.notes && <div className="mt-3"><p className="text-xs font-semibold uppercase text-slate-400">Notes</p><p className="whitespace-pre-wrap text-sm">{n.notes}</p></div>}
                  {n.recommendations && <div className="mt-3"><p className="text-xs font-semibold uppercase text-slate-400">Recommendations</p><p className="whitespace-pre-wrap text-sm">{n.recommendations}</p></div>}
                </article>
              ))}
            </div>
          )}

          {tab === 'record' && rec && (
            <form onSubmit={saveRecord} className="card space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Priority" hint="1 = most urgent, 5 = routine"><select className="input" value={rec.priority} onChange={(e) => setRec({ ...rec, priority: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
                <Field label="Risk level"><select className="input" value={rec.riskLevel} onChange={(e) => setRec({ ...rec, riskLevel: e.target.value })}><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option></select></Field>
              </div>
              <Field label="Medical / mental health history"><textarea className="input" rows={4} value={rec.medicalHistory} onChange={(e) => setRec({ ...rec, medicalHistory: e.target.value })} /></Field>
              <Field label="Current condition"><textarea className="input" rows={3} value={rec.currentCondition} onChange={(e) => setRec({ ...rec, currentCondition: e.target.value })} /></Field>
              <button className="btn-primary">Save record</button>
            </form>
          )}

          {tab === 'appointments' && (
            <ul className="card divide-y divide-slate-100">
              {d.appointments.length === 0 && <li className="p-6 text-center text-sm text-slate-500">No appointments with you.</li>}
              {d.appointments.map((a) => (
                <li key={a._id} className="flex items-center justify-between p-4 text-sm">
                  <span>{fmtDate(a.slotDate)} · {fmtTime(a.slotTime)}</span>
                  <span className="flex items-center gap-2">{a.status === 'completed' && <button type="button" className="btn-ghost btn-sm" onClick={() => { setNoteForm({ ...blankNote, appointmentId: a._id, visitDate: a.slotDate }); }}>Add note</button>}<StatusBadge status={a.status} /></span>
                </li>
              ))}
            </ul>
          )}

          {tab === 'feedback' && (
            <div className="space-y-4">
              <form onSubmit={saveFb} className="card space-y-3 p-5">
                <Field label="Feedback about this patient" hint="Visible to counselors and administrators only, not to the patient."><textarea className="input" rows={3} required value={fb} onChange={(e) => setFb(e.target.value)} /></Field>
                <button className="btn-primary btn-sm">Save feedback</button>
              </form>
              {d.feedback.map((f) => <div key={f._id} className="card p-4 text-sm"><p>{f.comments}</p><p className="mt-1 text-xs text-slate-400">{f.counselor?.name} · {fmtDate(f.createdAt)}</p></div>)}
            </div>
          )}
        </div>
      </div>

      <Modal wide open={Boolean(noteForm)} onClose={() => setNoteForm(null)} title={noteForm?._id ? 'Edit session note' : 'New session note'}>
        {noteForm && (
          <form onSubmit={saveNote} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Visit date"><input className="input" type="date" value={noteForm.visitDate} onChange={set('visitDate')} /></Field>
              <Field label={`Mood score: ${noteForm.moodScore}/10`} className="sm:col-span-2"><input type="range" min="1" max="10" className="w-full accent-brand-600" value={noteForm.moodScore} onChange={set('moodScore')} /></Field>
            </div>
            <Field label="Condition update"><textarea className="input" rows={2} value={noteForm.condition} onChange={set('condition')} /></Field>
            <Field label="Session notes (private)"><textarea className="input" rows={5} value={noteForm.notes} onChange={set('notes')} /></Field>
            <Field label="Recommendations / homework"><textarea className="input" rows={3} value={noteForm.recommendations} onChange={set('recommendations')} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={noteForm.sharedWithPatient} onChange={set('sharedWithPatient')} />Share the recommendations with the patient (notes and condition stay private)</label>
            <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setNoteForm(null)}>Cancel</button><button className="btn-primary">Save note</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
