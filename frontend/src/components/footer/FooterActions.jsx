import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import siteCopy from '@/data/siteCopy';

const navActions = siteCopy.nav.actions;
const chipBtn = 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-bank-border px-3 py-2 text-[11px] font-medium text-bank-text-muted transition-colors duration-200 hover:border-bank-primary/35 hover:text-bank-primary';
const formularBtn = 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-bank-signature px-3 py-2 text-[11px] font-semibold text-white transition-colors duration-200 hover:bg-bank-signature-hover';

export default function FooterActions() {
  const { user } = useAuth();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 xl:col-span-2" data-testid="footer-actions">
      <Link to="/formular" data-testid="footer-formular-btn" className={formularBtn}>
        <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
        {navActions.formular}
      </Link>
      <Link to="/dokument-upload" data-testid="footer-dokument-upload-btn" className={chipBtn}>
        <Upload className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
        {navActions.upload}
      </Link>
      {!user ? (
        <>
          <Link to="/login" data-testid="footer-login-btn" className={cn('shrink-0 rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-200', 'text-bank-text-muted hover:text-bank-text')}>
            {navActions.login}
          </Link>
          <Link
            to="/register"
            data-testid="footer-register-btn"
            className="group/cta inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-bank-primary px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_18px_-10px_rgb(var(--bank-primary)/0.8)] transition-[background-color,box-shadow] duration-200 hover:bg-bank-primary-hover hover:shadow-[0_10px_22px_-10px_rgb(var(--bank-primary)/0.9)]"
          >
            {navActions.register}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" strokeWidth={2} aria-hidden />
          </Link>
        </>
      ) : null}
    </div>
  );
}
