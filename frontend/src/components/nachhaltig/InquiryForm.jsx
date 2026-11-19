import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiUrl } from '@/lib/apiBase';
import { INTERESTS } from '@/data/nachhaltigeAktien';

const EMPTY = { first_name: '', last_name: '', email: '', phone: '', interests: [], message: '', privacy_consent: false, website: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const inputCls = 'block h-12 w-full rounded-xl border border-[#D3E5F3] bg-[#FFFFFF]/80 px-4 text-[15px] text-[#0B2D59] placeholder-[#0B2D59]/40 transition-[border-color,box-shadow] focus:border-[#4A90C9] focus:outline-none focus:ring-4 focus:ring-[#4A90C9]/15';
const labelCls = 'mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0B2D59]/70';

const Field = ({ label, children }) => (
  <label className="block"><span className={labelCls}>{label}</span>{children}</label>
);

export default function InquiryForm({ preselect }) {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState({ sending: false, error: '', done: false });
  useEffect(() => {
    const label = preselect?.label;
    const note = preselect?.message;
    if (!label || !INTERESTS.includes(label)) return;
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(label) ? f.interests : [...f.interests, label],
      message: !note || f.message.includes(note) ? f.message : (f.message.trim() ? `${f.message.trimEnd()}\n${note}` : note),
    }));
  }, [preselect]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggle = (i) => setForm((f) => ({ ...f, interests: f.interests.includes(i) ? f.interests.filter((x) => x !== i) : [...f.interests, i] }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.first_name.trim() || !form.last_name.trim()) return setState({ sending: false, done: false, error: 'Bitte geben Sie Vor- und Nachnamen an.' });
    if (!EMAIL_RE.test(form.email.trim())) return setState({ sending: false, done: false, error: 'Bitte geben Sie eine gültige E-Mail-Adresse an.' });
    if (!form.privacy_consent) return setState({ sending: false, done: false, error: 'Bitte bestätigen Sie die Datenschutzhinweise.' });
    setState({ sending: true, error: '', done: false });
    try {
      const res = await fetch(apiUrl('/api/sustainable-inquiry'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone: form.phone || null, message: form.message || null, website: form.website || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.accepted) throw new Error(typeof data?.detail === 'string' ? data.detail : 'Ihre Anfrage konnte nicht übermittelt werden. Bitte prüfen Sie Ihre Angaben.');
      setForm(EMPTY);
      setState({ sending: false, error: '', done: true });
    } catch (err) {
      setState({ sending: false, done: false, error: err.message });
    }
  };

  if (state.done) {
    return (
      <div className="mt-10 flex flex-col items-center gap-3 py-10 text-center" role="status" data-testid="inquiry-success">
        <CheckCircle2 className="h-10 w-10 text-[#137333]" strokeWidth={1.6} aria-hidden />
        <p className="max-w-md text-[16px] leading-relaxed text-[#0B2D59]">Vielen Dank für Ihr Interesse! Wir haben Ihre Anfrage erhalten und melden uns schnellstmöglich bei Ihnen.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto mt-10 max-w-[760px] space-y-5" data-testid="inquiry-form">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Vorname *"><input required value={form.first_name} onChange={set('first_name')} autoComplete="given-name" className={inputCls} data-testid="inquiry-first-name" /></Field>
        <Field label="Nachname *"><input required value={form.last_name} onChange={set('last_name')} autoComplete="family-name" className={inputCls} data-testid="inquiry-last-name" /></Field>
        <Field label="E-Mail-Adresse *"><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" className={inputCls} data-testid="inquiry-email" /></Field>
        <Field label="Telefonnummer"><input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className={inputCls} data-testid="inquiry-phone" /></Field>
      </div>
      <fieldset>
        <legend className={labelCls}>Interessengebiet</legend>
        <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {INTERESTS.map((i, idx) => (
            <label key={i} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-[14.5px] text-[#0B2D59]">
              <input type="checkbox" checked={form.interests.includes(i)} onChange={() => toggle(i)} className="h-4 w-4 accent-[#FF6500]" data-testid={`inquiry-interest-${idx}`} />
              {i}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Persönliche Nachricht">
        <textarea rows={4} maxLength={3000} value={form.message} onChange={set('message')} className={`${inputCls} h-auto py-3`} data-testid="inquiry-message" />
      </Field>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} className="hidden" aria-hidden />
      <label className="flex items-start gap-3 text-[13.5px] leading-relaxed text-[#0B2D59]/80">
        <input type="checkbox" required checked={form.privacy_consent} onChange={set('privacy_consent')} className="mt-1 h-4 w-4 shrink-0 accent-[#FF6500]" data-testid="inquiry-privacy" />
        <span>Ich habe die <Link to="/legal/privacy" target="_blank" className="font-semibold text-[#0B2D59] underline underline-offset-2 hover:text-[#FF6500]">Datenschutzhinweise</Link> zur Kenntnis genommen und bin damit einverstanden, dass meine Angaben zur Bearbeitung meiner Anfrage und zur Kontaktaufnahme verwendet werden. *</span>
      </label>
      {state.error ? <p className="text-[14px] font-medium text-[#C62828]" role="alert" data-testid="inquiry-error">{state.error}</p> : null}
      <div className="flex justify-center pt-2">
        <button type="submit" disabled={state.sending} className="group inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[linear-gradient(90deg,#FF7A1F_0%,#FF6500_55%,#E85400_100%)] px-8 text-[15px] font-semibold text-[#FFFFFF] transition-[transform,filter] duration-300 hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60" data-testid="inquiry-submit">
          {state.sending ? 'Wird gesendet…' : 'Beratung anfragen'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </div>
      <p className="text-center text-[12px] text-[#0B2D59]/55">* Pflichtfelder · Unverbindliche Anfrage, es werden keine Aufträge oder Verträge ausgelöst.</p>
    </form>
  );
}
