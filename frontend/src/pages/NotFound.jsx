import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Seite nicht gefunden';
  }, []);
  return (
    <main className="flex min-h-[70vh] items-center bg-bank-bg px-6" data-testid="not-found-page">
      <div className="mx-auto max-w-xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-bank-text-muted">Fehler 404</p>
        <h1 className="mt-3 font-serif text-4xl text-bank-text sm:text-5xl">Diese Seite gibt es nicht</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-bank-text-muted">
          Die aufgerufene Adresse ist nicht (mehr) vorhanden. Bitte prüfen Sie den Link oder wechseln Sie zur Startseite.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="rounded-full bg-bank-text px-6 py-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90" data-testid="not-found-home-link">
            Zur Startseite
          </Link>
          <Link to="/login" className="rounded-full border border-bank-border px-6 py-3 text-[14px] font-semibold text-bank-text transition-colors hover:bg-white" data-testid="not-found-login-link">
            Zum Kundenbereich
          </Link>
        </div>
      </div>
    </main>
  );
}
