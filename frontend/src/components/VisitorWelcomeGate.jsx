import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, Check, ChevronDown, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ACCEPT_ALL_COOKIE_PREFS,
  COOKIE_CONSENT_KEY,
  RESIDENCE_COUNTRIES,
  VISITOR_ROLES,
  hasVisitorProfile,
  openCookieSettings,
  saveCookieConsent,
  saveVisitorProfile,
} from '@/lib/visitorGate';

const NAVY = '#102B4E';
const CORAL = '#FF765E';

const NECESSARY_ONLY_COOKIE_PREFS = {
  necessary: true,
  preferences: false,
  statistics: false,
  marketing: false,
};

const fieldClass =
  'h-[52px] w-full appearance-none rounded-xl border border-[#E5E9EF] bg-white pl-4 pr-11 text-[15px] text-[#102B4E] outline-none transition-[border-color,box-shadow] duration-200 hover:border-[#cfd6e0] focus:border-[#FF765E] focus:ring-4 focus:ring-[#FF765E]/15';

const labelClass = 'mb-2 block text-[13px] font-semibold tracking-wide text-[#102B4E]';

const linkClass =
  'font-medium text-[#102B4E] underline decoration-[#FF765E]/60 underline-offset-4 transition-colors hover:text-[#FF765E]';

function SelectField({ id, label, value, onChange, testId, invalid, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={cn(fieldClass, invalid && 'border-[rgb(var(--bank-error))]')}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          data-testid={testId}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B4E]/60"
          strokeWidth={1.75}
        />
      </div>
    </div>
  );
}

export default function VisitorWelcomeGate() {
  const _p = useLocation().pathname;
  const isAdminPath = ['/admin', '/karriere', '/recruiting'].some((p) => _p.startsWith(p));
  const [isVisible, setIsVisible] = useState(false);
  const [residence, setResidence] = useState('DE');
  const [role, setRole] = useState('');
  const [isUsPerson, setIsUsPerson] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const [customSaved, setCustomSaved] = useState(false);

  useEffect(() => {
    if (!hasVisitorProfile()) {
      setIsVisible(true);
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, []);

  useEffect(() => {
    if (!isVisible) {
      document.body.style.overflow = '';
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return undefined;
    const onSaved = () => setCustomSaved(true);
    window.addEventListener('cookie-consent-updated', onSaved);
    return () => window.removeEventListener('cookie-consent-updated', onSaved);
  }, [isVisible]);

  const canAccept = Boolean(role) && !isUsPerson;

  const handleResidenceChange = (value) => {
    setResidence(value);
    if (value === 'US') {
      setIsUsPerson(true);
    }
  };

  const finish = (cookiePrefs) => {
    if (!role) {
      setRoleError(true);
      return;
    }
    if (isUsPerson) return;

    saveVisitorProfile({ residence, role, isUsPerson: false });
    if (cookiePrefs) {
      saveCookieConsent(cookiePrefs);
    } else if (!localStorage.getItem(COOKIE_CONSENT_KEY)) {
      saveCookieConsent(NECESSARY_ONLY_COOKIE_PREFS);
    }
    setIsVisible(false);
  };

  if (!isVisible || isAdminPath) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-end justify-center bg-[#102B4E]/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitor-welcome-title"
      data-testid="visitor-welcome-gate"
    >
      <div className="flex max-h-[100dvh] w-full max-w-[850px] flex-col overflow-hidden rounded-t-[20px] border border-[#E5E9EF] bg-white shadow-[0_40px_100px_-30px_rgba(16,43,78,0.45),0_8px_24px_-12px_rgba(16,43,78,0.18)] sm:max-h-[min(92vh,880px)] sm:rounded-[20px]">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-7 sm:px-10 sm:pb-8 sm:pt-10">
          <header>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#FF765E]">
              <span aria-hidden className="h-px w-8 bg-[#FF765E]" />
              Fröhlich Vermögensberatung
            </p>
            <h1
              id="visitor-welcome-title"
              className="mt-4 font-display text-[26px] font-normal leading-[1.2] tracking-[-0.01em] sm:text-[34px]"
              style={{ color: NAVY }}
            >
              Herzlich willkommen bei Fröhlich Vermögensberatung
            </h1>
            <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[#102B4E]/70">
              Damit wir Ihnen passende Informationen und Angebote bereitstellen können, benötigen wir zunächst einige
              Angaben.
            </p>
          </header>

          <section aria-label="Persönliche Angaben" className="mt-8 rounded-2xl bg-[#FAF8F6] p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              <SelectField
                id="visitor-residence"
                label="Ihr Wohnsitz"
                value={residence}
                onChange={handleResidenceChange}
                testId="visitor-residence"
              >
                {RESIDENCE_COUNTRIES.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>

              <div>
                <SelectField
                  id="visitor-role"
                  label="Ihre Besucherrolle"
                  value={role}
                  onChange={(v) => {
                    setRole(v);
                    setRoleError(false);
                  }}
                  testId="visitor-role"
                  invalid={roleError && !role}
                >
                  <option value="" disabled>
                    Bitte wählen Sie Ihre Besucherrolle
                  </option>
                  {VISITOR_ROLES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectField>
                {roleError && !role && (
                  <p className="mt-1.5 text-[12px] text-[rgb(var(--bank-error))]" data-testid="visitor-role-error">
                    Bitte wählen Sie Ihre Besucherrolle.
                  </p>
                )}
              </div>
            </div>

            <label
              className={cn(
                'mt-5 flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-xl border bg-white px-4 py-3 transition-colors duration-200',
                isUsPerson ? 'border-[#FF765E]' : 'border-[#E5E9EF] hover:border-[#cfd6e0]',
              )}
            >
              <input
                type="checkbox"
                className="peer sr-only"
                checked={isUsPerson}
                onChange={(e) => setIsUsPerson(e.target.checked)}
                data-testid="visitor-us-person"
              />
              <span
                aria-hidden
                className={cn(
                  'flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-[#FF765E]/20',
                  isUsPerson ? 'border-[#FF765E] bg-[#FF765E] text-white' : 'border-[#102B4E]/35 bg-white',
                )}
              >
                {isUsPerson && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
              <span className="text-[14px] leading-snug text-[#102B4E]">
                Ich bin US-Bürger oder habe meinen Wohnsitz in den USA.
              </span>
            </label>

            {isUsPerson && (
              <div
                className="mt-3 flex items-start gap-2 rounded-xl border border-[rgb(var(--bank-error))]/30 bg-[rgb(var(--bank-error))]/8 px-4 py-3"
                role="alert"
                data-testid="visitor-us-warning"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[rgb(var(--bank-error))]" strokeWidth={1.75} />
                <p className="text-[13px] leading-snug text-[rgb(var(--bank-error))]">
                  Diese Website richtet sich nicht an US-Personen. Der Zugang ist für US-Bürger und Einwohner der USA
                  nicht freigeschaltet.
                </p>
              </div>
            )}

            <p className="mt-4 text-[13px] text-[#102B4E]/70">
              Es gelten unsere{' '}
              <Link to="/legal/terms" target="_blank" rel="noopener noreferrer" className={linkClass} data-testid="visitor-terms-link">
                Nutzungsbedingungen
              </Link>
              .
            </p>
          </section>

          <section
            aria-labelledby="visitor-privacy-title"
            className="mt-5 flex gap-4 rounded-2xl border border-[#E5E9EF] bg-white p-5 sm:p-6"
            data-testid="visitor-privacy-card"
          >
            <span
              aria-hidden
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF765E]/10 text-[#FF765E]"
            >
              <Lock className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h2 id="visitor-privacy-title" className="text-[16px] font-semibold" style={{ color: NAVY }}>
                Ihre Privatsphäre ist uns wichtig
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#102B4E]/70">
                Wir verwenden Cookies, um unsere Webseite sicher bereitzustellen und Ihr Nutzungserlebnis zu verbessern.
                Mit Ihrer Zustimmung können wir zusätzliche Funktionen und Analyse-Technologien verwenden.
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-[#102B4E]/60">
                Ihre Einwilligung können Sie jederzeit widerrufen oder über „Einstellungen anpassen“ ändern.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[14px]">
                <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer" className={linkClass} data-testid="visitor-privacy-link">
                  Datenschutzerklärung
                </Link>
                <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer" className={linkClass} data-testid="visitor-cookie-policy-link">
                  Cookie-Richtlinie
                </Link>
              </div>
              {customSaved && (
                <p className="mt-3 text-[13px] font-medium text-[#102B4E]" data-testid="visitor-custom-saved">
                  Ihre Cookie-Auswahl wurde gespeichert.
                </p>
              )}
            </div>
          </section>
        </div>

        <footer className="shrink-0 border-t border-[#E5E9EF] bg-[#FAF8F6] px-5 py-4 sm:px-10 sm:py-5">
          {!canAccept && (
            <p className="mb-3 text-center text-[12px] text-[#102B4E]/60 sm:text-left" data-testid="visitor-accept-hint">
              {isUsPerson
                ? 'Für US-Personen ist der Zugang nicht freigeschaltet.'
                : 'Bitte wählen Sie zunächst Ihre Besucherrolle.'}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <button
              type="button"
              onClick={openCookieSettings}
              className="h-11 rounded-full px-4 text-[14px] font-medium text-[#102B4E]/75 underline-offset-4 transition-colors hover:text-[#102B4E] hover:underline sm:mr-auto sm:px-2"
              data-testid="visitor-cookie-settings-btn"
            >
              Einstellungen anpassen
            </button>
            {customSaved ? (
              <button
                type="button"
                disabled={!canAccept}
                onClick={() => finish(null)}
                className="h-12 rounded-full border border-[#102B4E] bg-white px-6 text-[15px] font-medium text-[#102B4E] transition-colors hover:bg-[#102B4E]/5 disabled:cursor-not-allowed disabled:opacity-45"
                data-testid="visitor-confirm-selection-btn"
              >
                Auswahl bestätigen
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAccept}
                onClick={() => finish(NECESSARY_ONLY_COOKIE_PREFS)}
                className="h-12 rounded-full border border-[#102B4E] bg-white px-6 text-[15px] font-medium text-[#102B4E] transition-colors hover:bg-[#102B4E]/5 disabled:cursor-not-allowed disabled:opacity-45"
                data-testid="visitor-necessary-only-btn"
              >
                Nur notwendige Cookies
              </button>
            )}
            <button
              type="button"
              disabled={!canAccept}
              onClick={() => finish(ACCEPT_ALL_COOKIE_PREFS)}
              className="h-12 rounded-full px-7 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(255,118,94,0.9)] transition-[background-color,opacity] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
              style={{ backgroundColor: CORAL }}
              data-testid="visitor-accept-btn"
            >
              Alle akzeptieren
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
