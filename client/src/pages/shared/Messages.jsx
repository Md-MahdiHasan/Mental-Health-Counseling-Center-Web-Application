import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import api, { toastError } from '../../utils/api';
import { Avatar, EmptyState, PageHeader, Spinner } from '../../components/ui';
import { timeAgo } from '../../utils/format';

export default function Messages() {
  const { currentUser } = useSelector((s) => s.user);
  const role = currentUser.roleName;
  const [params, setParams] = useSearchParams();
  const [contacts, setContacts] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const active = params.get('with');

  const loadContacts = useCallback(() => api.get('/messages/contacts').then(({ data }) => setContacts(data.contacts)).catch(toastError), []);
  const loadThread = useCallback(async () => {
    if (!active) return;
    try { const { data } = await api.get(`/messages/${active}`); setMsgs(data.messages); } catch (e) { toastError(e); }
  }, [active]);

  useEffect(() => { loadContacts(); }, [loadContacts]);
  useEffect(() => { setMsgs([]); loadThread().then(loadContacts); const t = setInterval(loadThread, 10000); return () => clearInterval(t); }, [loadThread, loadContacts]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);
  useEffect(() => { if (contacts?.length && !active && window.innerWidth >= 768) setParams({ with: contacts[0]._id }, { replace: true }); }, [contacts, active, setParams]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try { const { data } = await api.post(`/messages/${active}`, { text }); setMsgs((m) => [...m, data.message]); setText(''); loadContacts(); } catch (err) { toastError(err); } finally { setSending(false); }
  };

  if (!contacts) return <Spinner />;
  const other = contacts.find((c) => c._id === active);
  return (
    <>
      <PageHeader title="Messages" subtitle={role === 'patient' ? 'Secure messages with your counselors. For emergencies, call 999.' : 'Secure messages with your patients.'} />
      {contacts.length === 0 ? (
        <EmptyState title="No conversations yet" text={role === 'patient' ? 'Once a counselor approves your appointment, you can message them here.' : 'Patients with approved appointments appear here.'} />
      ) : (
        <div className="card grid h-[70vh] overflow-hidden md:grid-cols-[260px_1fr]">
          <ul className={`overflow-y-auto border-r border-slate-100 ${active ? 'hidden md:block' : ''}`}>
            {contacts.map((c) => (
              <li key={c._id}>
                <button type="button" onClick={() => setParams({ with: c._id })} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 ${active === c._id ? 'bg-brand-50' : ''}`}>
                  <Avatar src={c.image} name={c.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{c.name}</p>{c.unread > 0 && <span className="chip bg-brand-600 text-white">{c.unread}</span>}</div>
                    <p className="truncate text-xs text-slate-500">{c.last || c.specialization || 'Start a conversation'}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          {active && other ? (
            <div className="flex min-h-0 flex-col">
              <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
                <button type="button" className="btn-ghost btn-sm md:hidden" onClick={() => setParams({})} aria-label="Back to conversations">←</button>
                <Avatar src={other.image} name={other.name} size={34} /><p className="font-semibold">{other.name}</p>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-4" aria-live="polite">
                {msgs.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No messages yet. Say hello!</p>}
                {msgs.map((m) => {
                  const mine = m.senderRole === role;
                  return (
                    <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${mine ? 'rounded-br-sm bg-brand-600 text-white' : 'rounded-bl-sm bg-white text-slate-800 shadow-sm'}`}>
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <p className={`mt-1 text-[10px] ${mine ? 'text-brand-100' : 'text-slate-400'}`}>{timeAgo(m.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3">
                <label className="flex-1"><span className="sr-only">Message</span><input className="input" placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} /></label>
                <button className="btn-primary" disabled={sending || !text.trim()}>Send</button>
              </form>
            </div>
          ) : <div className="hidden items-center justify-center text-sm text-slate-400 md:flex">Choose a conversation</div>}
        </div>
      )}
    </>
  );
}
