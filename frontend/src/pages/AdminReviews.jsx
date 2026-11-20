import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, X, PenSquare, Trash2, ShieldCheck, AlertCircle, Star, Mail, Copy, MessageCircle, Beaker } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PageMeta from '@/components/PageMeta';
import { StarsDisplay } from '@/components/reviews/RatingStars';
import { reviewsApi, formatReviewDate } from '@/services/reviewsApi';
import stripOuterQuotes from '@/lib/stripOuterQuotes';
import { ReviewImportDialog } from '@/components/reviews/ReviewImportDialog';

const TABS = [
  { key: 'pending', label: 'Neu' },
  { key: 'approved', label: 'Freigegeben' },
  { key: 'rejected', label: 'Abgelehnt' },
  { key: '', label: 'Alle' },
];

const STATUS_META = {
  pending: { label: 'Ausstehend', cls: 'bg-amber-50 text-amber-800 border-amber-100' },
  approved: { label: 'Freigegeben', cls: 'bg-emerald-50 text-emerald-800 border-emerald-100' },
  rejected: { label: 'Abgelehnt', cls: 'bg-rose-50 text-rose-800 border-rose-100' },
};

const CUSTOMER_SINCE_OPTIONS = [
  { value: '', label: '— keine Angabe —' },
  { value: 'unter_1', label: 'weniger als 1 Jahr' },
  { value: '1_bis_3', label: '1–3 Jahre' },
  { value: '3_bis_5', label: '3–5 Jahre' },
  { value: 'ueber_5', label: 'mehr als 5 Jahre' },
];

const EditModal = ({ review, onClose, onSaved }) => {
  const [displayName, setDisplayName] = useState(review.display_name || '');
  const [isVerified, setIsVerified] = useState(!!review.is_verified);
  const [isFeatured, setIsFeatured] = useState(!!review.is_featured);
  const [customerSince, setCustomerSince] = useState(review.customer_since || '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await reviewsApi.moderate(review.id, {
        display_name: displayName.trim() || undefined,
        is_verified: isVerified,
        is_featured: isFeatured,
        customer_since: customerSince || null,
      });
      toast.success('Anzeige aktualisiert.');
      onSaved();
    } catch {
      toast.error('Speichern fehlgeschlagen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.28em] text-bank-text-muted">Bearbeiten</p>
            <h2 className="mt-1 font-serif text-xl text-bank-text">Öffentliche Darstellung</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-bank-text-muted hover:bg-neutral-100" aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 rounded-xl bg-neutral-50 p-3 text-[12.5px] leading-relaxed text-bank-text-muted">
          <span className="font-medium text-bank-text">Hinweis:</span> Der eigentliche Erfahrungstext bleibt unverändert.
          Sie ändern hier ausschließlich Anzeigename, Kundendauer, Verifizierung und Startseiten-Auswahl.
        </p>

        <label className="mt-5 block text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">
          Öffentlicher Anzeigename
        </label>
        <input
          type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80}
          className="mt-2 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] focus:border-bank-primary focus:outline-none"
          data-testid="admin-review-displayname"
          placeholder='z. B. "Michael K." oder "Michael – Kunde seit 2019"'
        />

        <label className="mt-5 block text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">
          Kunde seit (öffentlich)
        </label>
        <select
          value={customerSince}
          onChange={(e) => setCustomerSince(e.target.value)}
          className="mt-2 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] focus:border-bank-primary focus:outline-none"
          data-testid="admin-review-customer-since"
        >
          {CUSTOMER_SINCE_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>

        <label className="mt-5 flex items-center gap-3 text-[13px] text-bank-text">
          <input
            type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)}
            className="h-4 w-4"
            data-testid="admin-review-featured"
          />
          <span className="flex items-center gap-2">
            <Star className="h-4 w-4 text-bank-gold" strokeWidth={1.4} fill="currentColor" />
            Auf Startseite hervorheben
          </span>
        </label>

        <label className="mt-3 flex items-center gap-3 text-[13px] text-bank-text">
          <input
            type="checkbox" checked={isVerified} onChange={(e) => setIsVerified(e.target.checked)}
            className="h-4 w-4"
            data-testid="admin-review-verified"
          />
          Als „Verifizierte Bewertung" kennzeichnen (nur nach tatsächlicher Kundenprüfung setzen)
        </label>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-full">Abbrechen</Button>
          <Button onClick={save} disabled={saving} className="rounded-full" data-testid="admin-review-save">
            {saving ? 'Speichert …' : 'Speichern'}
          </Button>
        </div>
      </div>
    </div>
  );
};

const ResponseModal = ({ review, onClose, onSaved }) => {
  const [text, setText] = useState(review.admin_response || '');
  const [saving, setSaving] = useState(false);

  const save = async (removeInstead = false) => {
    setSaving(true);
    try {
      await reviewsApi.moderate(review.id, {
        admin_response: removeInstead ? '' : text.trim(),
      });
      toast.success(removeInstead ? 'Antwort entfernt.' : 'Antwort gespeichert.');
      onSaved();
    } catch {
      toast.error('Antwort konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.28em] text-bank-text-muted">Öffentliche Antwort</p>
            <h2 className="mt-1 font-serif text-xl text-bank-text">Antwort von Fröhlich Vermögensberatung</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-bank-text-muted hover:bg-neutral-100" aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-bank-border bg-neutral-50 p-3 text-[12.5px] leading-relaxed text-bank-text-muted">
          <span className="font-medium text-bank-text">Kundenstimme:</span> {stripOuterQuotes(review.text)}
        </div>

        <label className="mt-5 block text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">
          Ihre Antwort ({text.length}/1000)
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 1000))}
          rows={6}
          data-testid="admin-response-text"
          placeholder="Danke für Ihre Rückmeldung. Persönliche Nähe und langfristige Begleitung sind uns besonders wichtig …"
          className="mt-2 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] leading-relaxed focus:border-bank-primary focus:outline-none"
        />

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {review.admin_response && (
            <Button variant="outline" onClick={() => save(true)} disabled={saving} className="rounded-full border-rose-200 text-rose-700 hover:bg-rose-50" data-testid="admin-response-remove">
              Antwort entfernen
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className="rounded-full">Abbrechen</Button>
          <Button onClick={() => save(false)} disabled={saving || !text.trim()} className="rounded-full" data-testid="admin-response-save">
            {saving ? 'Speichert …' : 'Antwort speichern'}
          </Button>
        </div>
      </div>
    </div>
  );
};

const InviteModal = ({ onClose }) => {
  const [form, setForm] = useState({ email: '', first_name: '', last_name: '', note: '' });
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { toast.error('Bitte gültige E-Mail eingeben.'); return; }
    setSaving(true);
    try {
      const data = await reviewsApi.createInvite(form);
      setResult(data);
    } catch { toast.error('Einladung konnte nicht erstellt werden.'); }
    finally { setSaving(false); }
  };
  const copy = () => {
    navigator.clipboard.writeText(result.share_url).then(() => toast.success('Link kopiert.'));
  };
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.28em] text-bank-text-muted">Erfahrungs-Einladung</p>
            <h2 className="mt-1 font-serif text-xl text-bank-text">Persönlichen Link erstellen</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-bank-text-muted hover:bg-neutral-100" aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>
        {result ? (
          <div className="mt-5 space-y-4" data-testid="invite-result">
            <p className="text-[13.5px] text-bank-text-muted">
              {result.email_sent
                ? 'Die persönliche Einladung wurde per E-Mail versendet. Der Link ist 30 Tage gültig.'
                : 'Der Link wurde erstellt. Der automatische E-Mail-Versand ist nicht verfügbar — bitte kopieren Sie den Link und senden Sie ihn dem Kunden manuell.'}
            </p>
            {result.email_error && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12.5px] text-amber-800">
                E-Mail-Hinweis: {result.email_error}
              </p>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-bank-border bg-neutral-50 p-3">
              <input readOnly value={result.share_url} className="flex-1 bg-transparent font-mono text-[12.5px] outline-none" />
              <Button size="sm" variant="outline" className="rounded-full" onClick={copy}>
                <Copy className="mr-1.5 h-3.5 w-3.5" /> Kopieren
              </Button>
            </div>
            <div className="flex justify-end">
              <Button className="rounded-full" onClick={onClose}>Fertig</Button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">E-Mail des Kunden</span>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)}
                     className="mt-1 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] focus:border-bank-primary focus:outline-none"
                     data-testid="invite-email" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">Vorname (optional)</span>
                <input type="text" value={form.first_name} onChange={(e) => set('first_name', e.target.value)}
                       className="mt-1 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] focus:border-bank-primary focus:outline-none" />
              </label>
              <label className="block">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">Nachname (optional)</span>
                <input type="text" value={form.last_name} onChange={(e) => set('last_name', e.target.value)}
                       className="mt-1 w-full rounded-xl border border-bank-border px-3 py-2 text-[14px] focus:border-bank-primary focus:outline-none" />
              </label>
            </div>
            <label className="block">
              <span className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-bank-text-muted">Persönliche Notiz (optional)</span>
              <textarea rows={2} value={form.note} onChange={(e) => set('note', e.target.value)} maxLength={200}
                        className="mt-1 w-full rounded-xl border border-bank-border px-3 py-2 text-[13.5px] focus:border-bank-primary focus:outline-none"
                        placeholder="Vielen Dank für Ihr Vertrauen — wir freuen uns über Ihre kurze Rückmeldung." />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose} className="rounded-full">Abbrechen</Button>
              <Button onClick={submit} disabled={saving} className="rounded-full" data-testid="invite-create">
                {saving ? 'Erstellt …' : 'Link erstellen'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AdminReviews = () => {
  const [status, setStatus] = useState('pending');
  const [includeDemo, setIncludeDemo] = useState(false);
  const [items, setItems] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [demoCount, setDemoCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [responding, setResponding] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reviewsApi.adminList(status, { include_demo: includeDemo });
      setItems(data.items);
      setPendingCount(data.pending_count);
      setDemoCount(data.demo_count || 0);
    } catch (err) {
      toast.error('Bewertungen konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [status, includeDemo]);

  useEffect(() => { load(); }, [load]);

  const setStatusFor = async (id, newStatus) => {
    try {
      await reviewsApi.moderate(id, { status: newStatus });
      toast.success(newStatus === 'approved' ? 'Bewertung freigegeben.' : 'Bewertung abgelehnt.');
      load();
    } catch {
      toast.error('Aktion fehlgeschlagen.');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Möchten Sie diese Bewertung wirklich dauerhaft löschen?')) return;
    try {
      await reviewsApi.remove(id);
      toast.success('Bewertung gelöscht.');
      load();
    } catch {
      toast.error('Löschen fehlgeschlagen.');
    }
  };

  const seedDemo = async () => {
    setSeeding(true);
    try {
      const { data } = await (await import('@/services/apiClient')).default.post('/reviews/admin/demo/seed');
      if (data.inserted > 0) {
        toast.success(`${data.inserted} Demo-Kundenstimmen wurden erzeugt.`);
      } else {
        toast.message(data.message || 'Demo-Daten sind bereits vorhanden.');
      }
      setIncludeDemo(true);
      load();
    } catch { toast.error('Demo-Daten konnten nicht erzeugt werden.'); }
    finally { setSeeding(false); }
  };

  const deleteDemo = async () => {
    if (!window.confirm(`Möchten Sie alle ${demoCount} Demo-Kundenstimmen unwiderruflich löschen?`)) return;
    setSeeding(true);
    try {
      const client = (await import('@/services/apiClient')).default;
      const { data } = await client.delete('/reviews/admin/demo');
      toast.success(`${data.deleted} Demo-Einträge gelöscht.`);
      load();
    } catch { toast.error('Demo-Daten konnten nicht gelöscht werden.'); }
    finally { setSeeding(false); }
  };

  const counts = useMemo(() => ({ pending: pendingCount, demo: demoCount }), [pendingCount, demoCount]);

  return (
    <div className="p-6 sm:p-10" data-testid="admin-reviews-page">
      <PageMeta title="Admin — Kundenbewertungen" noIndex path="/admin/reviews" />

      <header className="mb-8 flex items-start justify-between gap-4 border-b border-bank-border pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-bank-text-muted">Moderation</p>
          <h1 className="mt-2 font-serif text-3xl text-bank-text">Kundenstimmen</h1>
          <p className="mt-1 text-sm text-bank-text-muted">
            Neue Kundenstimmen erfordern manuelle Freigabe, bevor sie öffentlich sichtbar sind.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {counts.pending > 0 && (
            <span
              className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-[12px] font-medium text-amber-800"
              data-testid="admin-pending-badge"
            >
              <AlertCircle className="h-4 w-4" strokeWidth={1.6} />
              {counts.pending} neue Bewertung{counts.pending === 1 ? '' : 'en'} — Freigabe erforderlich
            </span>
          )}
          <Button onClick={() => setInviting(true)} className="rounded-full" data-testid="admin-invite-btn">
            <Mail className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Erfahrung einladen
          </Button>
          <Button variant="outline" onClick={() => setImporting(true)} className="rounded-full" data-testid="admin-import-btn">
            Bewertungen importieren
          </Button>
          {importing ? <ReviewImportDialog onClose={() => setImporting(false)} onDone={load} /> : null}
        </div>
      </header>

      {/* Filter row */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map((t) => {
            const active = status === t.key;
            return (
              <button
                key={t.key || 'all'}
                onClick={() => setStatus(t.key)}
                role="tab"
                aria-selected={active}
                className={`rounded-full border px-4 py-2 text-[12.5px] transition-colors ${
                  active ? 'border-bank-primary bg-bank-primary text-white' : 'border-bank-border bg-white text-bank-text-muted hover:border-bank-primary/40'
                }`}
                data-testid={`admin-tab-${t.key || 'all'}`}
              >
                {t.label}
                {t.key === 'pending' && counts.pending > 0 && (
                  <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 text-[10px] text-white">{counts.pending}</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-full border border-bank-border bg-white px-3 py-1.5 text-[12.5px] text-bank-text-muted">
            <input
              type="checkbox"
              checked={includeDemo}
              onChange={(e) => setIncludeDemo(e.target.checked)}
              className="h-3.5 w-3.5"
              data-testid="admin-toggle-demo"
            />
            <Beaker className="h-3.5 w-3.5" strokeWidth={1.6} />
            Demo-Daten anzeigen
            {counts.demo > 0 && (
              <span className="rounded-full bg-neutral-100 px-1.5 text-[10.5px] font-mono">{counts.demo}</span>
            )}
          </label>
          {counts.demo === 0 ? (
            <Button size="sm" variant="outline" onClick={seedDemo} disabled={seeding} className="rounded-full" data-testid="admin-seed-demo">
              <Beaker className="mr-1.5 h-3.5 w-3.5" /> {seeding ? 'Erzeuge …' : '218 Demo erzeugen'}
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={deleteDemo} disabled={seeding} className="rounded-full border-rose-200 text-rose-700 hover:bg-rose-50" data-testid="admin-delete-demo">
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Demo löschen
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-bank-text-muted">Wird geladen …</p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-bank-border bg-neutral-50 p-6 text-center text-sm text-bank-text-muted" data-testid="admin-empty">
          In dieser Kategorie liegen aktuell keine Bewertungen vor.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((r) => {
            const meta = STATUS_META[r.status] || STATUS_META.pending;
            return (
              <div
                key={r.id}
                className={`rounded-2xl border p-6 shadow-editorial-sm ${r.is_demo ? 'border-dashed border-amber-300 bg-amber-50/30' : 'border-bank-border bg-white'}`}
                data-testid="admin-review-item"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <StarsDisplay value={r.rating} size={16} />
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] ${meta.cls}`}>
                        {meta.label}
                      </span>
                      {r.is_demo && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-amber-900"
                          data-testid="admin-demo-badge"
                        >
                          <Beaker className="h-3.5 w-3.5" strokeWidth={1.8} /> DEMO
                        </span>
                      )}
                      {r.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-emerald-800">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} /> Verifiziert
                        </span>
                      )}
                      {r.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-bank-gold/40 bg-bank-gold/10 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-bank-gold" data-testid={`admin-featured-badge-${r.id}`}>
                          <Star className="h-3.5 w-3.5" strokeWidth={1.4} fill="currentColor" /> Auf Startseite
                        </span>
                      )}
                      {r.admin_response && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-bank-primary/20 bg-bank-primary/5 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-bank-primary">
                          <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} /> Beantwortet
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-serif text-lg text-bank-text">{r.display_name}</p>
                    <p className="mt-1 text-[12.5px] text-bank-text-muted">
                      {r.first_name} {r.last_name} · <span className="font-mono">{r.email}</span> · {formatReviewDate(r.created_at)}
                    </p>
                    {r.held_for_review ? (
                      <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900" data-testid="admin-review-hold-reason">
                        Zur Prüfung zurückgehalten: {r.hold_reason}
                      </p>
                    ) : null}
                    <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-bank-text">{stripOuterQuotes(r.text)}</p>
                    {r.admin_response && (
                      <div className="mt-3 rounded-xl border-l-2 border-bank-gold bg-bank-gold/[0.04] px-3 py-2" data-testid={`admin-review-response-${r.id}`}>
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-bank-accent-strong">
                          Antwort von Fröhlich Vermögensberatung
                        </p>
                        <p className="mt-1 font-serif text-[13.5px] italic leading-relaxed text-bank-text">
                          {stripOuterQuotes(r.admin_response)}
                        </p>
                      </div>
                    )}
                    {r.moderated_at && (
                      <p className="mt-3 text-[11.5px] uppercase tracking-[0.16em] text-bank-text-muted">
                        Moderation: {r.moderated_by || '—'} · {formatReviewDate(r.moderated_at)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-stretch gap-2">
                    {r.status !== 'approved' && (
                      <Button size="sm" className="rounded-full" onClick={() => setStatusFor(r.id, 'approved')} data-testid={`admin-approve-${r.id}`}>
                        <Check className="mr-1.5 h-3.5 w-3.5" /> Freigeben
                      </Button>
                    )}
                    {r.status !== 'rejected' && (
                      <Button variant="outline" size="sm" className="rounded-full" onClick={() => setStatusFor(r.id, 'rejected')} data-testid={`admin-reject-${r.id}`}>
                        <X className="mr-1.5 h-3.5 w-3.5" /> Ablehnen
                      </Button>
                    )}
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => setResponding(r)} data-testid={`admin-respond-${r.id}`}>
                      <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                      {r.admin_response ? 'Antwort bearbeiten' : 'Antworten'}
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => setEditing(r)} data-testid={`admin-edit-${r.id}`}>
                      <PenSquare className="mr-1.5 h-3.5 w-3.5" /> Bearbeiten
                    </Button>
                    <Button
                      variant="outline" size="sm"
                      className="rounded-full border-rose-200 text-rose-700 hover:bg-rose-50"
                      onClick={() => remove(r.id)}
                      data-testid={`admin-delete-${r.id}`}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Löschen
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <EditModal review={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
      {responding && (
        <ResponseModal review={responding} onClose={() => setResponding(null)} onSaved={() => { setResponding(null); load(); }} />
      )}
      {inviting && (
        <InviteModal onClose={() => setInviting(false)} />
      )}
    </div>
  );
};

export default AdminReviews;
