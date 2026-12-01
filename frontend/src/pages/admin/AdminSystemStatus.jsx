import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Activity, AlertTriangle, CheckCircle2, Clock, Database, Mail, Play, RefreshCw, ShieldCheck } from 'lucide-react';
import { AdminSubpageLayout, AdminSubpageHeader, AdminSurfaceCard } from '@/components/admin/AdminSubpageChrome';
import { Button } from '@/components/ui/button';
import { getApiBase } from '@/lib/apiBase';
import { FullBackupCard } from '@/components/admin/FullBackupCard';
import { cn } from '@/lib/utils';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–');
const HEALTH = {
  ok: { label: 'OK', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  pending: { label: 'Noch kein Lauf', cls: 'bg-slate-50 text-slate-600 border-slate-200', Icon: Clock },
  overdue: { label: 'Überfällig', cls: 'bg-amber-50 text-amber-800 border-amber-300', Icon: AlertTriangle },
  stale: { label: 'Veraltet', cls: 'bg-amber-50 text-amber-800 border-amber-300', Icon: AlertTriangle },
  unknown: { label: 'Unbekannt', cls: 'bg-slate-50 text-slate-600 border-slate-200', Icon: Clock },
  error: { label: 'Fehler', cls: 'bg-rose-50 text-rose-700 border-rose-300', Icon: AlertTriangle },
  warning: { label: 'Warnung', cls: 'bg-amber-50 text-amber-800 border-amber-300', Icon: AlertTriangle },
};

const Badge = ({ status, testid }) => {
  const h = HEALTH[status] || HEALTH.unknown;
  return (
    <span data-testid={testid} className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold', h.cls)}>
      <h.Icon size={12} /> {h.label}
    </span>
  );
};

const Section = ({ title, Icon, children, testid }) => (
  <div data-testid={testid}>
    <AdminSurfaceCard className="p-5">
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-bank-text"><Icon size={16} /> {title}</h2>
      <div className="overflow-x-auto">{children}</div>
    </AdminSurfaceCard>
  </div>
);

const th = 'px-2 py-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-bank-text-muted';
const td = 'px-2 py-2 align-top text-[12.5px] text-bank-text';

const JobsTable = ({ jobs, onRun, busy }) => (
  <table className="w-full min-w-[860px]" data-testid="system-jobs-table">
    <thead><tr><th className={th}>Prozess</th><th className={th}>Status</th><th className={th}>Letzter Lauf</th><th className={th}>Letzter Erfolg</th><th className={th}>Nächster Lauf</th><th className={th}>Fehler 24 h</th><th className={th} /></tr></thead>
    <tbody>
      {jobs.map((j) => (
        <tr key={j.name} className="border-t border-bank-border" data-testid={`system-job-${j.name}`}>
          <td className={td}><p className="font-semibold">{j.name}</p><p className="text-[11px] text-bank-text-muted">{j.description} · {j.schedule}</p></td>
          <td className={td}><Badge status={j.health} testid={`system-job-health-${j.name}`} /></td>
          <td className={td}>{fmt(j.last_run)}<p className="text-[11px] text-bank-text-muted">{j.last_source || ''}{j.last_http_status ? ` · HTTP ${j.last_http_status}` : ''}{j.last_records != null ? ` · ${j.last_records} Datensätze` : ''}</p></td>
          <td className={td}>{fmt(j.last_success)}</td>
          <td className={td}>{fmt(j.next_run)}</td>
          <td className={cn(td, j.failures_24h ? 'font-semibold text-rose-700' : '')}>{j.failures_24h}</td>
          <td className={td}>
            <Button size="sm" variant="outline" disabled={busy === j.name} onClick={() => onRun(j.name)} data-testid={`system-job-run-${j.name}`}>
              <Play size={12} /> Jetzt ausführen
            </Button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const FreshnessTable = ({ rows }) => (
  <table className="w-full min-w-[560px]" data-testid="system-freshness-table">
    <thead><tr><th className={th}>Datenbereich</th><th className={th}>Status</th><th className={th}>Letzte Aktualisierung</th><th className={th}>Alter</th><th className={th}>Datensätze</th></tr></thead>
    <tbody>
      {rows.map((f) => (
        <tr key={f.collection} className="border-t border-bank-border">
          <td className={td}>{f.label}</td>
          <td className={td}><Badge status={f.status} /></td>
          <td className={td}>{fmt(f.last)}</td>
          <td className={td}>{f.age_min == null ? '–' : f.age_min < 120 ? `${Math.round(f.age_min)} Min.` : `${Math.round(f.age_min / 60)} Std.`}</td>
          <td className={td}>{f.records ?? '–'}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const SimpleList = ({ rows, cols, empty, testid }) => (
  rows.length === 0 ? <p className="text-[12.5px] text-bank-text-muted" data-testid={testid}>{empty}</p> : (
    <table className="w-full min-w-[560px]" data-testid={testid}>
      <thead><tr>{cols.map((c) => <th key={c.k} className={th}>{c.l}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-bank-border">{cols.map((c) => <td key={c.k} className={td}>{c.f ? c.f(r[c.k]) : (r[c.k] ?? '–')}</td>)}</tr>)}</tbody>
    </table>
  )
);

export default function AdminSystemStatus() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(async () => {
    try {
      const { data: d } = await axios.get(`${getApiBase()}/api/admin/system/status`, { withCredentials: true });
      setData(d);
    } catch {
      toast.error('Systemstatus konnte nicht geladen werden.');
    }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);

  const run = async (name) => {
    if (!window.confirm(`Prozess „${name}“ jetzt manuell starten?`)) return;
    setBusy(name);
    try {
      await axios.post(`${getApiBase()}/api/admin/system/jobs/${name}/run`, {}, { withCredentials: true });
      toast.success('Prozess gestartet. Der Status aktualisiert sich in wenigen Sekunden.');
      setTimeout(load, 4000);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Start fehlgeschlagen.');
    } finally {
      setBusy(null);
    }
  };

  const s = data?.security;
  return (
    <AdminSubpageLayout>
      <AdminSubpageHeader eyebrow="Admin · Betrieb" title="Systemstatus & Aktualisierungen" titleIcon={Activity}
        description="Hintergrundprozesse, Aktualität der Finanzdaten und Nachrichten, Fehler, Sicherheit, Buchungen und Datensicherungen auf einen Blick." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {data && <Badge status={data.overall} testid="system-overall" />}
        <span className="text-[12px] text-bank-text-muted">Stand {fmt(data?.generated_at)} · {data?.scheduler?.mode}</span>
        <Button size="sm" variant="outline" onClick={load} data-testid="system-refresh"><RefreshCw size={12} /> Aktualisieren</Button>
      </div>
      {!data ? <div className="h-40 animate-pulse rounded bg-bank-border/30" /> : (
        <div className="space-y-5">
          {data.errors.length > 0 && (
            <div className="rounded border border-rose-300 bg-rose-50 p-4 text-[13px] text-rose-800" data-testid="system-critical-banner">
              <AlertTriangle size={14} className="mr-1 inline" /> {data.errors.length} fehlgeschlagene Aktualisierung(en) – zuletzt {data.errors[0].job} am {fmt(data.errors[0].at)}: {data.errors[0].detail}
            </div>
          )}
          <Section title="Hintergrundprozesse" Icon={Clock} testid="system-jobs"><JobsTable jobs={data.jobs} onRun={run} busy={busy} /></Section>
          <Section title="Aktualität der Daten" Icon={Database} testid="system-freshness"><FreshnessTable rows={data.freshness} /></Section>
          <Section title="Fehlerprotokoll" Icon={AlertTriangle} testid="system-errors">
            <SimpleList testid="system-errors-list" rows={data.errors} empty="Keine fehlgeschlagenen Aktualisierungen protokolliert."
              cols={[{ k: 'at', l: 'Zeit', f: fmt }, { k: 'job', l: 'Prozess' }, { k: 'source', l: 'Auslöser' }, { k: 'http_status', l: 'HTTP' }, { k: 'detail', l: 'Meldung' }]} />
          </Section>
          <Section title="Sicherheitsprotokoll" Icon={ShieldCheck} testid="system-security">
            <p className="mb-3 text-[12.5px] text-bank-text" data-testid="system-security-summary">
              Fehlgeschlagene Anmeldungen (24 h): <b>{s.failed_logins_24h}</b> · Erfolgreiche Anmeldungen (24 h): <b>{s.successful_logins_24h}</b> · Gesperrte Kennungen: <b>{s.locked_identifiers}</b> · Aktive Sitzungen: <b>{s.active_sessions}</b>
            </p>
            <SimpleList testid="system-security-list" rows={s.recent} empty="Noch keine Ereignisse."
              cols={[{ k: 'at', l: 'Zeit', f: fmt }, { k: 'kind', l: 'Ereignis' }, { k: 'email', l: 'Konto' }, { k: 'ip', l: 'IP' }, { k: 'actor', l: 'Ausgelöst von' }]} />
          </Section>
          <Section title="Buchungsprotokoll (Admin-Geldbuchungen)" Icon={Activity} testid="system-bookings">
            <SimpleList testid="system-bookings-list" rows={data.bookings} empty="Noch keine protokollierten Admin-Geldbuchungen."
              cols={[{ k: 'at', l: 'Zeit', f: fmt }, { k: 'admin', l: 'Admin' }, { k: 'customer', l: 'Kunde' }, { k: 'action', l: 'Art' }, { k: 'amount', l: 'Betrag' }, { k: 'before', l: 'Saldo vorher' }, { k: 'after', l: 'Saldo nachher' }]} />
          </Section>
          <Section title="E-Mail-Versand" Icon={Mail} testid="system-emails">
            <p className="mb-3 text-[12.5px] text-bank-text" data-testid="system-emails-summary">
              Vom Mailanbieter angenommen (24 h): <b>{data.emails?.accepted_24h ?? 0}</b> · Abgelehnte/fehlgeschlagene Versuche (24 h, jeder Wiederholungsversuch einzeln): <b>{data.emails?.failed_24h ?? 0}</b>
            </p>
            <SimpleList testid="system-emails-list" rows={data.emails?.recent || []} empty="Noch keine E-Mails protokolliert."
              cols={[{ k: 'at', l: 'Zeit', f: fmt }, { k: 'to', l: 'Empfänger' }, { k: 'subject', l: 'Betreff' }, { k: 'status', l: 'Status', f: (v) => (v === 'accepted' ? 'angenommen' : 'fehlgeschlagen') }, { k: 'http', l: 'HTTP' }, { k: 'code', l: 'Meldung' }]} />
          </Section>
          <Section title="Datensicherungen" Icon={Database} testid="system-backups">
            <div className="mb-4"><FullBackupCard /></div>
            <SimpleList testid="system-backups-list" rows={data.backups} empty="Keine Sicherungsdateien in /app/backups gefunden."
              cols={[{ k: 'file', l: 'Datei' }, { k: 'at', l: 'Erstellt', f: fmt }, { k: 'size_mb', l: 'Größe (MB)' }]} />
          </Section>
        </div>
      )}
    </AdminSubpageLayout>
  );
}
