import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Lock, ArrowRight, User, KeyRound } from 'lucide-react';
import axios from 'axios';
import { getApiBase } from '@/lib/apiBase';

// Session 82.96 — Supabase-RPC `verify_formular_access_code` ersetzt durch
// `POST /api/formular-access/verify` (FastAPI/Mongo, SHA-256-Hash, 24-h-Session).

const SESSION_KEY = 'formular_session_id';
const API = getApiBase();

const PasswordPage = () => {
  const [password, setPassword] = useState('');
  const [usedByName, setUsedByName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shaking, setShaking] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get('abgelaufen')) {
      toast.info('Ihre Sitzung ist abgelaufen. Bitte geben Sie Ihren Zugangscode erneut ein.', { id: 'formular-abgelaufen' });
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = usedByName.trim();
    const code = password.trim();
    if (!name) { toast.error('Bitte geben Sie Ihren Namen ein'); return; }
    if (!code) { toast.error('Bitte geben Sie Ihren Zugangscode ein'); return; }

    setSubmitting(true);
    try {
      const { data } = await axios.post(
        `${API}/api/formular-access/verify`,
        {
          code,
          used_by_name: name,
          user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        },
        { withCredentials: true },
      );
      if (!data?.session_id) throw new Error('Keine Session zurückgegeben');
      sessionStorage.setItem(SESSION_KEY, data.session_id);
      sessionStorage.removeItem('formular_auth');
      navigate('/banks');
    } catch (err) {
      setShaking(true);
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Ungültiger Zugangscode. Bitte prüfen Sie Ihre Eingabe.');
      setTimeout(() => setShaking(false), 500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[linear-gradient(160deg,#FFFFFF_0%,#EAF5FD_45%,#D6EBF9_100%)] py-12">
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        @media (prefers-reduced-motion: reduce) {
          .animate-shake { animation: none !important; }
        }
      `}</style>

      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none">
        <path d="M0 620 C 260 520, 520 700, 820 600 S 1260 470, 1440 560 L1440 900 L0 900 Z" fill="#CFE6F7" fillOpacity="0.55" />
        <path d="M0 720 C 300 640, 600 800, 900 700 S 1300 620, 1440 690 L1440 900 L0 900 Z" fill="#B9DBF3" fillOpacity="0.45" />
        <path d="M0 180 C 320 90, 640 260, 960 170 S 1320 80, 1440 140 L1440 0 L0 0 Z" fill="#FFFFFF" fillOpacity="0.7" />
        <path d="M0 640 C 300 560, 560 720, 860 625 S 1280 500, 1440 585" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="2" />
      </svg>
      <div className="pointer-events-none absolute left-1/2 top-[-10%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[#FFFFFF]/70 blur-3xl" aria-hidden />

      <div className={`relative z-10 w-full max-w-[500px] px-4 sm:px-6 ${shaking ? 'animate-shake' : ''}`}>
        <div className="mb-10 flex justify-center">
          <img src="/assets/logo/hx-capital-logo.png?v=1" alt="HX Capital Fondsmanagement" className="mx-auto h-[5.5rem] w-full max-w-[min(100%,420px)] object-contain mix-blend-multiply sm:h-[7rem]" data-testid="formular-logo" />
        </div>

        <div className="relative overflow-hidden rounded-[32px] border border-[#FFFFFF]/80 bg-[#EAF5FD]/55 px-6 pb-20 pt-11 shadow-[0_30px_70px_-35px_rgba(11,45,89,0.45),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl sm:px-11 sm:pt-12" data-testid="formular-card">
          <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full" viewBox="0 0 500 64" preserveAspectRatio="none">
            <path d="M0 30 C 120 6, 260 52, 380 26 S 470 14, 500 22 L500 64 L0 64 Z" fill="#0B2D59" />
            <path d="M0 30 C 120 6, 260 52, 380 26 S 470 14, 500 22" fill="none" stroke="#FF6500" strokeWidth="3" />
          </svg>

          <div className="mb-9 flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#0B2D59]/70">Zugang · Tresor</p>
            <h1 className="mt-4 font-display text-[2.3rem] font-normal leading-tight text-[#0B2D59] sm:text-[2.75rem]">
              Sicherer <span className="text-[#FF6500]">Zugang</span>
            </h1>
            <div className="mt-4 h-[2px] w-12 rounded-full bg-[#FF6500]" aria-hidden />
            <p className="mt-5 max-w-xs text-[15px] leading-[1.65] text-[#0B2D59]/70">
              Bitte geben Sie Ihren Zugangscode ein.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" data-testid="formular-verify-form">
            <label className="block">
              <span className="mb-2 block pl-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0B2D59]/70">Vor- und Nachname</span>
              <span className="relative block">
              <User className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#0B2D59]" strokeWidth={1.8} aria-hidden />
              <input
                type="text"
                value={usedByName}
                onChange={(e) => setUsedByName(e.target.value)}
                placeholder="Vor- und Nachname"
                autoComplete="name"
                aria-label="Ihr Name"
                data-testid="formular-verify-name"
                className="block h-14 w-full rounded-2xl border border-[#D3E5F3] bg-[#FFFFFF]/75 pl-12 pr-4 text-[16px] text-[#0B2D59] placeholder-[#0B2D59]/40 transition-[border-color,box-shadow] duration-200 focus:border-[#4A90C9] focus:outline-none focus:ring-4 focus:ring-[#4A90C9]/15"
              />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block pl-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0B2D59]/70">Zugangscode</span>
              <span className="relative block">
              <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#0B2D59]" strokeWidth={1.8} aria-hidden />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ABCD1234"
                autoFocus
                aria-label="Zugangscode"
                data-testid="formular-verify-code"
                className="block h-14 w-full rounded-2xl border border-[#D3E5F3] bg-[#FFFFFF]/75 pl-12 pr-4 font-mono text-[16px] tracking-[0.18em] text-[#0B2D59] placeholder-[#0B2D59]/40 transition-[border-color,box-shadow] duration-200 focus:border-[#4A90C9] focus:outline-none focus:ring-4 focus:ring-[#4A90C9]/15"
              />
              </span>
            </label>
            <button
              type="submit"
              disabled={submitting}
              data-testid="formular-verify-submit"
              className="group !mt-7 relative inline-flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(90deg,#FF7A1F_0%,#FF6500_55%,#E85400_100%)] text-[13px] font-semibold uppercase tracking-[0.24em] text-[#FFFFFF] shadow-[0_14px_28px_-14px_rgba(255,101,0,0.85)] transition-[transform,box-shadow,filter] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-14px_rgba(255,101,0,0.95)] hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6500]/30 disabled:opacity-60 motion-reduce:hover:translate-y-0"
            >
              {submitting ? 'Wird geprüft…' : 'Weiter'}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2} />
            </button>
          </form>

          <div className="mt-8 flex items-center justify-center gap-2" data-testid="formular-security-note">
            <Lock className="h-3.5 w-3.5 text-[#FF6500]" strokeWidth={2.2} aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0B2D59]/70">256-bit · Verschlüsselt</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PasswordPage;
