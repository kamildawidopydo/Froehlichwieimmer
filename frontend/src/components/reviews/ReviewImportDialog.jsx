import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import apiClient from '@/services/apiClient';

const COLS = { name: ['name', 'kundenname'], rating: ['sterne', 'rating', 'bewertung'], date: ['datum', 'date'], text: ['text', 'bewertungstext', 'kommentar'], topics: ['thema', 'themen', 'kategorie'], response: ['antwort', 'unternehmensantwort'], response_date: ['antwort_datum', 'antwortdatum'] };

function parseCsv(raw) {
  const delim = (raw.split('\n')[0].match(/;/g) || []).length >= (raw.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw[i];
    if (q) {
      if (c === '"' && raw[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') { q = false; } else { cell += c; }
    } else if (c === '"') { q = true; } else if (c === delim) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && raw[i + 1] === '\n') { i += 1; }
      row.push(cell); cell = ''; if (row.some((x) => x.trim())) { rows.push(row); } row = [];
    } else { cell += c; }
  }
  row.push(cell); if (row.some((x) => x.trim())) { rows.push(row); }
  const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  const idx = Object.fromEntries(Object.entries(COLS).map(([k, names]) => [k, head.findIndex((h) => names.includes(h))]));
  return rows.map((r) => ({
    name: r[idx.name] || '', rating: parseInt(r[idx.rating], 10) || 0, date: r[idx.date] || '', text: r[idx.text] || '',
    topics: idx.topics >= 0 ? (r[idx.topics] || '').split(/[|,]/).map((t) => t.trim()).filter(Boolean) : [],
    response: idx.response >= 0 ? r[idx.response] || null : null, response_date: idx.response_date >= 0 ? r[idx.response_date] || null : null,
  }));
}

export function ReviewImportDialog({ onClose, onDone }) {
  const [rows, setRows] = useState([]);
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const onFile = (f) => f && f.text().then((t) => setRows(parseCsv(t.replace(/^\uFEFF/, ''))));
  const submit = async () => {
    setBusy(true);
    try {
      const { data } = await apiClient.post('/reviews/admin/import', { source: source || 'CSV-Import', rows });
      setResult(data); toast.success(`${data.imported} Bewertungen importiert.`); onDone();
    } catch { toast.error('Import fehlgeschlagen.'); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="review-import-dialog">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6">
        <h2 className="font-serif text-2xl text-bank-text">Echte Bewertungen importieren</h2>
        <p className="mt-2 text-sm text-bank-text-muted">CSV-Datei mit Kopfzeile: <code>name;sterne;datum;text;thema;antwort;antwort_datum</code>. Datum als TT.MM.JJJJ, Themen mit „|“ trennen. Bereits vorhandene Texte werden übersprungen.</p>
        <p className="mt-2 text-xs text-bank-text-muted">Nur echte Bewertungen importieren, für deren Veröffentlichung eine Freigabe der Kundinnen und Kunden vorliegt.</p>
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Herkunft, z. B. Google-Bewertungen" className="mt-4 w-full rounded-lg border border-bank-border px-3 py-2 text-sm" data-testid="review-import-source" />
        <input type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} className="mt-3 block w-full text-sm" data-testid="review-import-file" />
        {rows.length ? <p className="mt-3 text-sm text-bank-text" data-testid="review-import-count">{rows.length} Zeilen erkannt.</p> : null}
        {result ? (
          <div className="mt-3 rounded-lg bg-bank-surface p-3 text-sm" data-testid="review-import-result">
            Importiert: {result.imported} · Duplikate übersprungen: {result.duplicates} · Fehlerhafte Zeilen: {result.errors.length}
            {result.errors.slice(0, 5).map((e) => <p key={e.row} className="text-xs text-rose-700">Zeile {e.row}: {e.reason}</p>)}
          </div>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} className="rounded-full" data-testid="review-import-close">Schließen</Button>
          <Button onClick={submit} disabled={busy || !rows.length} className="rounded-full" data-testid="review-import-submit">{busy ? 'Importiere …' : 'Importieren'}</Button>
        </div>
      </div>
    </div>
  );
}
