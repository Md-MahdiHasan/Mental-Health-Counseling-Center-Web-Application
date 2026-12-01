import { useState } from 'react';
import { toast } from 'react-toastify';
import api, { toastError } from '../../utils/api';
import { Field, Modal } from '../../components/ui';
import { money } from '../../utils/format';

const METHODS = [
  { v: 'bkash', l: 'bKash', c: 'bg-pink-600' }, { v: 'nagad', l: 'Nagad', c: 'bg-orange-500' },
  { v: 'rocket', l: 'Rocket', c: 'bg-violet-700' }, { v: 'card', l: 'Card', c: 'bg-slate-700' },
];

export default function PayModal({ appt, onClose, onPaid }) {
  const [method, setMethod] = useState('bkash');
  const [f, setF] = useState({ accountNumber: '', transactionId: '', cardNumber: '', expiry: '', cvc: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post(`/patient/appointments/${appt._id}/pay`, { method, ...f });
      toast.success(data.message); onPaid();
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const mfs = method !== 'card';
  return (
    <Modal open onClose={onClose} title={`Pay ${money(appt.amount)}`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Payment method">
          {METHODS.map((m) => (
            <button key={m.v} type="button" role="radio" aria-checked={method === m.v} onClick={() => setMethod(m.v)}
              className={`rounded-lg border-2 py-2 text-sm font-semibold ${method === m.v ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
              <span className={`mx-auto mb-1 block h-2 w-8 rounded ${m.c}`} />{m.l}
            </button>
          ))}
        </div>
        {mfs ? (
          <>
            <ol className="list-decimal space-y-1 rounded-lg bg-slate-50 p-3 pl-8 text-xs text-slate-600">
              <li>Open your {METHODS.find((m) => m.v === method).l} app and choose <strong>Send Money / Payment</strong>.</li>
              <li>Pay <strong>{money(appt.amount)}</strong> to the center's merchant number <strong>01700-000000</strong>.</li>
              <li>Enter your wallet number and the Transaction ID (TrxID) below. An administrator will verify it.</li>
            </ol>
            <Field label="Your wallet number"><input className="input" inputMode="numeric" placeholder="01XXXXXXXXX" required value={f.accountNumber} onChange={set('accountNumber')} /></Field>
            <Field label="Transaction ID"><input className="input uppercase" placeholder="e.g. 9BK7H2K9LQ" required value={f.transactionId} onChange={set('transactionId')} /></Field>
          </>
        ) : (
          <>
            <Field label="Card number" hint="Test card: 4242 4242 4242 4242"><input className="input" inputMode="numeric" autoComplete="cc-number" required value={f.cardNumber} onChange={set('cardNumber')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry (MM/YY)"><input className="input" placeholder="12/28" autoComplete="cc-exp" required value={f.expiry} onChange={set('expiry')} /></Field>
              <Field label="CVC"><input className="input" inputMode="numeric" autoComplete="cc-csc" maxLength={4} required value={f.cvc} onChange={set('cvc')} /></Field>
            </div>
            <p className="text-xs text-slate-500">Demo gateway: card details are validated but never stored. Only the last four digits are kept on your receipt.</p>
          </>
        )}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Processing…' : `Pay ${money(appt.amount)}`}</button>
      </form>
    </Modal>
  );
}
