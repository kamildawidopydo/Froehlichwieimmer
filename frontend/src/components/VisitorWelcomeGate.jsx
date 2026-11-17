import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ACCEPT_ALL_COOKIE_PREFS, hasVisitorProfile, saveCookieConsent, saveVisitorProfile } from '@/lib/visitorGate';
import { W, EASE, NECESSARY_ONLY } from '@/components/welcome/welcomeTheme';
import { WelcomeBrandPanel, WelcomeBrandMobile } from '@/components/welcome/WelcomeBrandPanel';
import { CountryPicker } from '@/components/welcome/CountryPicker';
import { RolePicker } from '@/components/welcome/RolePicker';
import { CookieCategory } from '@/components/welcome/CookieCategory';

const STEPS = [
  { label: 'Persönliche Angaben', short: 'Ihr Profil' },
  { label: 'Ihre Privatsphäre', short: 'Privatsphäre' },
];

const legalLink = 'text-[#0B2D59] underline decoration-[#1688C7]/60 underline-offset-4 transition-colors hover:text-[#1688C7]';

function Progress({ step, onSelect }) {
  return (
    <nav aria-label="Fortschritt" className="flex items-center gap-5" data-testid="welcome-progress">
      {STEPS.map(({ label, short }, i) => (
        <button
          key={label}
          type="button"
          onClick={() => onSelect(i)}
          aria-current={step === i ? 'step' : undefined}
          className="group min-w-0 flex-1 text-left"
          data-testid={`welcome-step-tab-${i + 1}`}
        >
          <span
            className={cn(
              'block truncate text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors',
              step === i ? 'text-[#0B2D59]' : 'text-[#6B86A6] group-hover:text-[#0B2D59]/80',
            )}
          >
            0{i + 1} — <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </span>
          <span className="mt-2.5 block h-[2px] overflow-hidden rounded-full" style={{ backgroundColor: W.line }}>
            <motion.span
              className="block h-full"
              style={{ backgroundColor: W.gold }}
              initial={false}
              animate={{ width: step >= i ? '100%' : '0%' }}
              transition={{ duration: 0.5, ease: EASE }}
            />
          </span>
        </button>
      ))}
    </nav>
  );
}

function UsCheck({ checked, onChange }) {
  return (
    <div className="rounded-xl border bg-[#FFFFFF] p-4 sm:p-5" style={{ borderColor: checked ? '#e7b4ad' : W.line }}>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em]" style={{ color: W.orange }}>
        US-Personen-Abfrage
      </p>
      <label className="mt-3 flex cursor-pointer items-start gap-3.5">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          data-testid="visitor-us-person"
        />
        <span
          aria-hidden
          className={cn(
            'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-300 peer-focus-visible:ring-4 peer-focus-visible:ring-[#1688C7]/25',
          )}
          style={{ backgroundColor: checked ? W.gold : '#C9D9E8' }}
        >
          <span
            className={cn(
              'absolute left-1 top-1 h-4 w-4 rounded-full bg-white transition-transform duration-300 motion-reduce:transition-none',
              checked && 'translate-x-5',
            )}
          />
        </span>
        <span className="text-[14px] leading-snug" style={{ color: W.text }}>
          Ich bin US-Bürger oder habe meinen Wohnsitz in den USA.
        </span>
      </label>
      {checked && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[rgb(var(--bank-error))]/8 px-3 py-2.5" role="alert" data-testid="visitor-us-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[rgb(var(--bank-error))]" strokeWidth={1.75} />
          <p className="text-[13px] leading-snug text-[rgb(var(--bank-error))]">
            Diese Website richtet sich nicht an US-Personen. Der Zugang ist für US-Bürger und Einwohner der USA nicht
            freigeschaltet.
          </p>
        </div>
      )}
    </div>
  );
}

const FieldLabel = ({ children }) => (
  <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.16em]" style={{ color: W.text }}>
    {children}
  </p>
);

function ProfileStep({ residence, onResidence, role, onRole, roleError, isUsPerson, onUs }) {
  return (
    <div className="space-y-6">
      <header>
        <h3 id="visitor-welcome-title" className="font-display text-[1.75rem] font-light leading-tight sm:text-[2rem]" style={{ color: W.text }}>
          Schön, dass Sie da sind.
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[#0B2D59]/70">
          Mit wenigen Angaben können wir Ihren Besuch optimal auf Sie abstimmen.
        </p>
      </header>
      <div>
        <FieldLabel>Ihr Wohnsitz</FieldLabel>
        <CountryPicker value={residence} onChange={onResidence} />
      </div>
      <div>
        <FieldLabel>Ihre Besucherrolle</FieldLabel>
        <RolePicker value={role} onChange={onRole} invalid={roleError && !role} />
        {roleError && !role && (
          <p className="mt-2 text-[12.5px] text-[rgb(var(--bank-error))]" data-testid="visitor-role-error">
            Bitte wählen Sie Ihre Besucherrolle.
          </p>
        )}
      </div>
      <UsCheck checked={isUsPerson} onChange={onUs} />
    </div>
  );
}

function PrivacyStep({ prefs, setPrefs, notice }) {
  return (
    <div className="space-y-5">
      <header>
        <h3 id="visitor-welcome-title" className="font-display text-[1.75rem] font-light leading-tight sm:text-[2rem]" style={{ color: W.text }}>
          Ihre Daten. Ihre Entscheidung.
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[#0B2D59]/70">
          Der Schutz Ihrer persönlichen Daten hat für uns höchste Priorität. Entscheiden Sie selbst, welche Cookies Sie
          zulassen möchten.
        </p>
      </header>
      <div className="space-y-3">
        <CookieCategory
          id="necessary"
          title="Notwendige Cookies"
          badge="Immer aktiv"
          description="Erforderlich für den sicheren Betrieb der Webseite, z. B. zum Speichern Ihrer Angaben und Einwilligung."
          checked
          locked
        />
        <CookieCategory
          id="statistics"
          title="Analyse-Cookies"
          badge="Optional"
          description="Eigene Auswertung von Seitenaufrufen, Klicks und Geräteinformationen, um die Webseite zu verbessern."
          checked={prefs.statistics}
          onChange={(v) => setPrefs((p) => ({ ...p, statistics: v }))}
        />
        <CookieCategory
          id="marketing"
          title="Marketing-Cookies"
          badge="Optional"
          description="Für personalisierte Inhalte und Werbung. Derzeit setzen wir keine Marketing-Technologien ein."
          checked={prefs.marketing}
          onChange={(v) => setPrefs((p) => ({ ...p, marketing: v }))}
        />
      </div>
      <p className="text-[12.5px] leading-relaxed text-[#0B2D59]/65">
        Ihre Einwilligung können Sie jederzeit über die Cookie-Einstellungen im Seitenfuß widerrufen oder ändern.
      </p>
      {notice && (
        <p className="rounded-lg px-3 py-2.5 text-[13px]" style={{ backgroundColor: `${W.gold}1a`, color: W.text }} role="status" data-testid="visitor-consent-notice">
          {notice}
        </p>
      )}
    </div>
  );
}

const btnBase =
  'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-[12.5px] sm:text-[13px] font-medium transition-[background-color,border-color,color,opacity] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1688C7]/30';

export default function VisitorWelcomeGate() {
  const _p = useLocation().pathname;
  const isAdminPath = ['/admin', '/karriere', '/recruiting'].some((p) => _p.startsWith(p));
  const reduce = useReducedMotion();
  const [isVisible, setIsVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [residence, setResidence] = useState('DE');
  const [role, setRole] = useState('');
  const [isUsPerson, setIsUsPerson] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const [prefs, setPrefs] = useState({ statistics: false, marketing: false });
  const [notice, setNotice] = useState('');
  const scrollerRef = useRef(null);

  useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  }, [step]);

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

  const handleResidence = (value) => {
    setResidence(value);
    if (value === 'US') setIsUsPerson(true);
  };

  const goNext = () => {
    if (!role) {
      setRoleError(true);
      return;
    }
    setStep(1);
  };

  const decide = (cookiePrefs) => {
    saveCookieConsent(cookiePrefs);
    if (isUsPerson) {
      setNotice('Ihre Cookie-Auswahl wurde gespeichert. Für US-Personen ist der Zugang zu dieser Webseite nicht freigeschaltet.');
      return;
    }
    if (!role) {
      setNotice('');
      setRoleError(true);
      setStep(0);
      return;
    }
    saveVisitorProfile({ residence, role, isUsPerson: false });
    setIsVisible(false);
  };

  if (!isVisible || isAdminPath) return null;

  const d = reduce ? 0 : 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 * d }}
      className="fixed inset-0 z-[10000] flex items-stretch justify-center bg-[#0B2D59]/40 backdrop-blur-[6px] md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitor-welcome-title"
      data-testid="visitor-welcome-gate"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 * d, scale: reduce ? 1 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 * d, ease: EASE }}
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-transparent md:h-[min(860px,92vh)] md:max-w-[680px] md:rounded-[24px] md:shadow-[0_60px_120px_-40px_rgba(11,31,58,0.6),0_20px_40px_-20px_rgba(11,31,58,0.3)] lg:grid lg:h-[min(720px,92vh)] lg:max-w-[1000px] lg:grid-cols-[2fr_3fr]"
      >
        <WelcomeBrandPanel />
        <WelcomeBrandMobile />

        <section className="flex min-h-0 flex-1 flex-col bg-[#FFFFFF]/95 backdrop-blur-[14px] [-webkit-backdrop-filter:blur(14px)] lg:h-full" data-testid="welcome-interactive-panel">
          <div className="shrink-0 px-5 pt-5 sm:px-8 md:px-10 md:pt-9">
            <Progress step={step} onSelect={(i) => (i === 1 ? setStep(1) : setStep(0))} />
          </div>

          <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 md:px-10 md:py-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 24 * d }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 * d }}
                transition={{ duration: 0.35 * d, ease: EASE }}
                data-testid={`welcome-step-${step + 1}`}
              >
                {step === 0 ? (
                  <ProfileStep
                    residence={residence}
                    onResidence={handleResidence}
                    role={role}
                    onRole={(v) => {
                      setRole(v);
                      setRoleError(false);
                    }}
                    roleError={roleError}
                    isUsPerson={isUsPerson}
                    onUs={setIsUsPerson}
                  />
                ) : (
                  <PrivacyStep prefs={prefs} setPrefs={setPrefs} notice={notice} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <footer className="shrink-0 border-t bg-[#FFFFFF]/80 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8 md:px-10" style={{ borderColor: W.line }}>
            {step === 0 ? (
              <div className="flex items-center justify-between gap-4">
                <button type="button" onClick={() => setStep(1)} className="text-[13px] font-medium text-[#0B2D59] underline-offset-4 hover:text-[#172B4D] hover:underline" data-testid="welcome-skip-to-privacy">
                  Direkt zur Cookie-Auswahl
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className={cn(btnBase, 'min-w-[150px] px-6 text-[14.5px] text-white shadow-[0_10px_24px_-12px_rgba(11,45,89,0.65)] transition-[background-color,box-shadow] hover:bg-[#123d73] hover:shadow-[0_14px_28px_-12px_rgba(11,45,89,0.7)]')}
                  style={{ backgroundColor: W.navy }}
                  data-testid="welcome-next-btn"
                >
                  Weiter <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <button type="button" onClick={() => decide(ACCEPT_ALL_COOKIE_PREFS)} className={cn(btnBase, 'col-span-2 font-semibold text-white hover:brightness-95 sm:col-span-1')} style={{ backgroundColor: W.gold }} data-testid="visitor-accept-btn">
                  Alle akzeptieren
                </button>
                <button type="button" onClick={() => decide(NECESSARY_ONLY)} className={cn(btnBase, 'border bg-[#FFFFFF] hover:bg-[#EAF7FF]')} style={{ borderColor: W.navy, color: W.navy }} data-testid="visitor-necessary-only-btn">
                  Nur notwendige Cookies
                </button>
                <button
                  type="button"
                  onClick={() => decide({ necessary: true, preferences: false, statistics: prefs.statistics, marketing: prefs.marketing })}
                  className={cn(btnBase, 'border bg-[#FFFFFF] hover:bg-[#EAF7FF]')}
                  style={{ borderColor: W.navy, color: W.navy }}
                  data-testid="visitor-save-selection-btn"
                >
                  Auswahl speichern
                </button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[12px] text-[#0B2D59] md:justify-start">
              {step === 1 && (
                <button type="button" onClick={() => setStep(0)} className="inline-flex items-center gap-1 hover:text-[#1688C7]" data-testid="welcome-back-btn">
                  <ArrowLeft className="h-3 w-3" /> Zurück
                </button>
              )}
              <Link to="/legal/terms" target="_blank" rel="noopener noreferrer" className={legalLink} data-testid="visitor-terms-link">
                Nutzungsbedingungen
              </Link>
              <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer" className={legalLink} data-testid="visitor-privacy-link">
                Datenschutz
              </Link>
              <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer" className={legalLink} data-testid="visitor-cookie-policy-link">
                Cookie-Informationen
              </Link>
            </div>
          </footer>
        </section>
      </motion.div>
    </motion.div>
  );
}
