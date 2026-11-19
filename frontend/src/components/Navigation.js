import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, FileText, ChevronDown, Search, Upload, ArrowRight, Coins, TrendingUp, BookOpen, Users, Home, Newspaper, Briefcase, Scale, Landmark, CalendarClock, Wallet, PiggyBank, LayoutGrid, Compass, Leaf, ShieldCheck, HeartHandshake, Baby, GraduationCap, LineChart, Layers, PieChart, ListChecks, Calculator, Lock, Gavel, Receipt, HelpCircle, FolderOpen, Building2, Target, Sparkles, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import CommandPalette from '@/components/CommandPalette';
import NotificationCenter from '@/components/NotificationCenter';
import StockNotificationBell from '@/components/StockNotificationBell';
import ThemeToggle from '@/components/ThemeToggle';
import BrandLogo from '@/components/BrandLogo';
import siteCopy from '@/data/siteCopy';
import { CustomerServiceTopBar } from '@/components/NavCustomerServiceContact';
import useCareerVisible from '@/lib/useCareerVisible';

const { nav: navCopy } = siteCopy;
const navGroups = navCopy.groups;
const newsLink = navCopy.news;
const navActions = navCopy.actions;

const GROUP_ICON = { angebote: Coins, strategie: TrendingUp, wissen: BookOpen, unternehmen: Users };

const LINK_ICON = {
  '/comparison': Scale, '/kredit': Landmark, '/spezial-aif': PieChart, '/produkte/festgeld': CalendarClock,
  '/produkte/flexgeld': Wallet, '/produkte/tagesgeld': PiggyBank, '/strategie': LayoutGrid, '/strategie/anlagestile': Compass,
  '/strategie/nachhaltigkeit': Leaf, '/strategie/schutz-steuerung': ShieldCheck, '/strategie/altersvorsorge': HeartHandshake,
  '/strategie/generationen': Baby, '/wissen': GraduationCap, '/handeln': LineChart, '/themen': Layers,
  '/fonds-grundlagen': PieChart, '/how-it-works': ListChecks, '/calculator': Calculator, '/security': Lock,
  '/compliance': Gavel, '/savings-education': Receipt, '/faq': HelpCircle, '/dokumente': FolderOpen, '/about': Building2,
  '/philosophie': Target, '/leistungen': Sparkles, '/contact': Mail,
};

/* Spalten-Gliederung des Mega-Menüs — nur vorhandene Links, nichts Neues. */
const MEGA_SECTIONS = {
  angebote: [
    { title: 'Sparen & Anlegen', icon: Coins, paths: ['/comparison', '/produkte/festgeld', '/produkte/tagesgeld', '/produkte/flexgeld'] },
    { title: 'Vermögensaufbau', icon: TrendingUp, paths: ['/spezial-aif'] },
    { title: 'Finanzierung', icon: Landmark, paths: ['/kredit'] },
  ],
  strategie: [
    { title: 'Strategie & Stile', icon: Compass, paths: ['/strategie', '/strategie/anlagestile', '/strategie/nachhaltigkeit'] },
    { title: 'Vorsorge & Absicherung', icon: ShieldCheck, paths: ['/strategie/schutz-steuerung', '/strategie/altersvorsorge', '/strategie/generationen'] },
  ],
  wissen: [
    { title: 'Grundlagen', icon: BookOpen, paths: ['/wissen', '/handeln', '/themen', '/fonds-grundlagen'] },
    { title: 'Werkzeuge & Hilfe', icon: Calculator, paths: ['/how-it-works', '/calculator', '/faq'] },
    { title: 'Sicherheit & Recht', icon: Lock, paths: ['/security', '/compliance', '/savings-education'] },
  ],
  unternehmen: [
    { title: 'Über Fröhlich', icon: Users, paths: ['/about', '/philosophie', '/leistungen'] },
    { title: 'Service', icon: Mail, paths: ['/dokumente', '/contact'] },
  ],
};

const megaSections = (group) => {
  const byPath = Object.fromEntries(group.links.map((l) => [l.path, l]));
  const defined = MEGA_SECTIONS[group.id] || [];
  const used = new Set(defined.flatMap((s) => s.paths));
  const rest = group.links.filter((l) => !used.has(l.path));
  const sections = defined.map((s) => ({ ...s, links: s.paths.map((p) => byPath[p]).filter(Boolean) })).filter((s) => s.links.length);
  if (rest.length) sections.push({ title: 'Weitere', icon: LayoutGrid, links: rest });
  return sections;
};

const topItemCls = (active) =>
  cn(
    'relative flex cursor-pointer flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-bank-primary/50',
    active ? 'bg-bank-primary/10 text-bank-primary' : 'text-bank-text hover:bg-white/60 hover:text-bank-primary',
  );

const ActiveBar = ({ show }) =>
  show ? <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-bank-primary" /> : null;

const TopIcon = ({ icon: Icon, compact }) => (
  <Icon
    aria-hidden
    strokeWidth={1.6}
    className={cn('h-[18px] w-[18px] transition-[opacity,height] duration-300 motion-reduce:transition-none', compact && 'h-0 opacity-0')}
  />
);

function MegaPanel({ group, isNavLinkActive, onNavigate }) {
  const sections = megaSections(group);
  const Icon = GROUP_ICON[group.id] || LayoutGrid;
  return (
    <div
      className="grid overflow-hidden rounded-2xl bg-[#FFFFFF] shadow-[0_24px_60px_-24px_rgba(15,35,65,0.35)] ring-1 ring-bank-ink/5 dark:bg-bank-surface"
      style={{ gridTemplateColumns: `13rem repeat(${sections.length}, minmax(13rem, 16.5rem))` }}
      data-testid={`mega-menu-${group.id}`}
    >
      <div className="bg-[#EAF7FF] p-6 dark:bg-bank-surface-elev">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-bank-primary/10 text-bank-primary">
          <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
        </span>
        <p className="mt-4 text-[17px] font-semibold text-bank-ink">{group.label}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-bank-text-muted">{group.links.length} Bereiche im Überblick</p>
      </div>
      {sections.map((s) => (
        <div key={s.title} className="border-l border-bank-ink/[0.07] p-6">
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-bank-ink">
            <s.icon className="h-3.5 w-3.5 text-bank-primary" strokeWidth={1.8} aria-hidden />
            {s.title}
          </p>
          <ul className="space-y-1">
            {s.links.map((link) => {
              const active = isNavLinkActive(link);
              const LIcon = LINK_ICON[link.path] || ArrowRight;
              return (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    onClick={onNavigate}
                    data-testid={`nav-${link.name.toLowerCase().replace(/\s/g, '-')}`}
                    className={cn(
                      'group/item -mx-2 flex items-start gap-3 rounded-xl px-2 py-2 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-bank-primary/50',
                      active ? 'bg-bank-primary/10' : 'hover:bg-[#EAF7FF] dark:hover:bg-white/5',
                    )}
                  >
                    <LIcon
                      aria-hidden
                      strokeWidth={1.6}
                      className={cn('mt-0.5 h-4 w-4 shrink-0', active || link.accent ? 'text-bank-primary' : 'text-bank-ink/60 group-hover/item:text-bank-primary')}
                    />
                    <span className="min-w-0">
                      <span className={cn('block text-[14px] font-medium leading-tight', active || link.accent ? 'text-bank-primary' : 'text-bank-ink group-hover/item:text-bank-primary')}>
                        {link.name}
                      </span>
                      {link.desc && <span className="mt-0.5 block text-[12px] leading-snug text-bank-text-muted">{link.desc}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Navigation — Light chrome sitewide (white bar, dark text).
 */
const Navigation = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const closeTimer = useRef(null);
  const openedAt = useRef(0);
  const { user, logout } = useAuth();
  const careerVisible = useCareerVisible();
  const navigate = useNavigate();
  const location = useLocation();
  const headerRef = useRef(null);

  // Height is stable now (no compact shrink) — measure once + on resize only.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;

    let raf = 0;
    let lastH = -1;

    const applyHeight = (height) => {
      const rounded = Math.round(height);
      if (rounded === lastH) return;
      lastH = rounded;
      document.documentElement.style.setProperty('--site-nav-h', `${rounded}px`);
    };

    const scheduleSync = (height) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => applyHeight(height));
    };

    scheduleSync(header.offsetHeight);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const box = entry?.borderBoxSize?.[0];
      const height = box?.blockSize ?? entry?.contentRect?.height ?? header.offsetHeight;
      scheduleSync(height);
    });
    observer.observe(header);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const readY = () => window.scrollY || document.documentElement.scrollTop || 0;
    const onScroll = () => {
      const y = readY();
      setScrolled((prev) => (prev ? y > 8 : y > 48));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape' && paletteOpen) setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenGroup(null);
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    setScrolled(y > 12);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!openGroup) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpenGroup(null); };
    const onDown = (e) => { if (!headerRef.current?.contains(e.target)) setOpenGroup(null); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [openGroup]);

  const enterGroup = (id) => { clearTimeout(closeTimer.current); setOpenGroup((cur) => { if (cur !== id) openedAt.current = Date.now(); return id; }); };
  const toggleGroup = (id) => {
    clearTimeout(closeTimer.current);
    if (openGroup === id && Date.now() - openedAt.current < 400) return;
    openedAt.current = Date.now();
    setOpenGroup(openGroup === id ? null : id);
  };
  const leaveGroup = () => { clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => setOpenGroup(null), 180); };

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  const isActive = (path) => location.pathname === path;
  const isNavLinkActive = (link) => {
    if (link.path === '/news') {
      return location.pathname === '/news' || location.pathname.startsWith('/news/');
    }
    return isActive(link.path);
  };
  const hideAuthenticatedNavWidgets = location.pathname === '/login';
  const userHomePath =
    user?.role === 'admin'
      ? '/admin'
      : user?.onboarding_completed
        ? '/dashboard'
        : '/onboarding';
  const userHomeLabel =
    user?.role === 'admin' || user?.onboarding_completed ? navActions.dashboard : navActions.onboarding;

  const linkMuted = 'text-bank-text-muted hover:text-bank-text';
  const linkActive = 'text-bank-text';
  const chipBtn =
    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-bank-border px-2.5 py-2 text-[11px] font-medium text-bank-text-muted transition-colors duration-200 hover:border-bank-primary/35 hover:text-bank-primary xl:px-3';
  const formularBtn =
    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-bank-signature px-2.5 py-2 text-[11px] font-semibold text-white transition-colors duration-200 hover:bg-bank-signature-hover xl:px-3';

  return (
    <header
      ref={headerRef}
      data-site-nav
      className="sticky top-0 z-[100] overflow-visible"
    >
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none',
          scrolled ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]',
        )}
        data-testid="nav-topbar-wrap"
      >
        <div className="min-h-0 overflow-hidden">
          <CustomerServiceTopBar />
        </div>
      </div>
      <nav
        role="navigation"
        aria-label="Hauptnavigation"
        data-scrolled={scrolled ? 'true' : 'false'}
        className={cn(
          'relative overflow-visible bg-bank-bg/75 backdrop-blur-[14px] [-webkit-backdrop-filter:blur(14px)] transition-[background-color,box-shadow] duration-500 ease-out',
          scrolled && 'shadow-[0_8px_32px_rgba(15,35,65,0.08)]',
        )}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-bank-primary/25 to-transparent opacity-80"
        />

        <div
          className={cn(
            'relative mx-auto flex w-full max-w-[1600px] items-center gap-4 overflow-visible px-5 transition-[min-height] duration-500 ease-out motion-reduce:transition-none lg:gap-6 lg:px-12 xl:gap-4 xl:px-8',
            scrolled ? 'min-h-[3.75rem] sm:min-h-[4rem]' : 'min-h-[5rem] sm:min-h-[5.25rem]',
          )}
        >
          <Link
            to="/"
            data-testid="nav-logo"
            className="relative z-40 flex shrink-0 items-center overflow-visible py-1.5 transition-opacity duration-200 hover:opacity-90"
          >
            {/* Session 81.11 — Header-Overlap-Fix: Logo darf ab lg nicht mehr in die
                Main-Nav-Zone hineinragen. Vorher: max-w-[26rem] lg / [28rem] xl
                (bis 448 px), was bei 1440 zusammen mit dem zentrierten Menu-Bar
                zu Overlap zwischen Logo und „Angebote" führte. Neu: schlanker
                gestuft, damit alle 4 Zonen (Brand · MainNav · Account · Icons)
                nebeneinander atmen und nichts überschneidet. */}
            <BrandLogo
              className={cn('origin-left transition-transform duration-500 ease-out motion-reduce:transition-none', scrolled && 'scale-[0.8]')}
              imgClassName="h-[42px] w-auto max-w-[min(75vw,15rem)] object-contain object-left sm:h-[46px] sm:max-w-[16rem] md:h-[50px] md:max-w-[17rem] lg:h-[52px] lg:max-w-[17rem] xl:h-[56px] xl:max-w-[19rem]"
            />
          </Link>

          {/* Desktop — compact dropdown navigation.
              Session 81.11 — flex-1 entfernt: sonst kollidiert die Main-Nav
              horizontal mit der Actions-Zone rechts, weil beide `shrink-0`-
              Inhalte tragen. Actions-Zone verwendet stattdessen `ml-auto`
              (siehe unten) und wird sauber rechts geankert. */}
          <div
            className="z-30 hidden flex-1 items-center justify-center overflow-visible min-[1600px]:flex"
            role="menubar"
          >
            <div className="flex items-center gap-x-1 overflow-visible">
              {navGroups.map((group) => {
                const hasActiveChild = group.links.some((l) => isNavLinkActive(l));
                const open = openGroup === group.id;
                return (
                  <div
                    key={group.id}
                    className="relative shrink-0"
                    role="group"
                    aria-label={group.label}
                    onPointerEnter={(e) => { if (e.pointerType === 'mouse') enterGroup(group.id); }}
                    onPointerLeave={(e) => { if (e.pointerType === 'mouse') leaveGroup(); }}
                    onFocus={() => enterGroup(group.id)}
                    onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) leaveGroup(); }}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-haspopup="true"
                      onClick={() => toggleGroup(group.id)}
                      className={topItemCls(hasActiveChild || open)}
                      data-testid={`nav-group-${group.id}`}
                    >
                      <TopIcon icon={GROUP_ICON[group.id] || LayoutGrid} compact={scrolled} />
                      <span className="flex items-center gap-1">
                        {group.label}
                        <ChevronDown className={cn('h-3 w-3 opacity-60 transition-transform duration-200', open && 'rotate-180')} strokeWidth={1.8} />
                      </span>
                      <ActiveBar show={hasActiveChild} />
                    </button>
                    <AnimatePresence>
                      {open && (
                        <div className="absolute -left-2 top-full z-[120] w-max pt-2">
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: 'easeOut' }}
                        >
                          <MegaPanel group={group} isNavLinkActive={isNavLinkActive} onNavigate={() => setOpenGroup(null)} />
                        </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              <Link to="/" data-testid="nav-home" className={topItemCls(location.pathname === '/')}>
                <TopIcon icon={Home} compact={scrolled} />
                Startseite
                <ActiveBar show={location.pathname === '/'} />
              </Link>
              <Link to={newsLink.path} data-testid="nav-news" className={topItemCls(isNavLinkActive(newsLink))}>
                <TopIcon icon={Newspaper} compact={scrolled} />
                {newsLink.name}
                <ActiveBar show={isNavLinkActive(newsLink)} />
              </Link>
              <Link to="/nachhaltige-aktien" data-testid="nav-nachhaltige-aktien" className={topItemCls(location.pathname.startsWith('/nachhaltige-aktien'))}>
                <TopIcon icon={Leaf} compact={scrolled} />
                Nachhaltige Aktien
                <ActiveBar show={location.pathname.startsWith('/nachhaltige-aktien')} />
              </Link>
              {careerVisible && (
                <Link to="/karriere" data-testid="nav-karriere" className={topItemCls(location.pathname.startsWith('/karriere'))}>
                  <TopIcon icon={Briefcase} compact={scrolled} />
                  Karriere
                  <ActiveBar show={location.pathname.startsWith('/karriere')} />
                </Link>
              )}
            </div>
          </div>

          {/* Session 81.11 — Account+Icon-Zone: ml-auto ankert rechtsbündig,
              gap großzügig, damit „Formular", „Upload", „Mein Depot",
              „Dashboard", „Abmelden" und rechte Icon-Gruppe optisch getrennt
              bleiben. */}
          <div className="relative z-40 ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-2.5">
            <div className="hidden items-center gap-1.5 min-[1600px]:flex min-[1600px]:gap-2">
              <Link
                to="/formular"
                data-testid="nav-formular-btn"
                title={navActions.formular}
                aria-label={navActions.formular}
                className={formularBtn}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                <span className="hidden min-[1400px]:inline">{navActions.formular}</span>
              </Link>
              <Link
                to="/dokument-upload"
                data-testid="nav-dokument-upload-btn"
                title={navActions.upload}
                aria-label={navActions.upload}
                className={chipBtn}
              >
                <Upload className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                <span className="hidden xl:inline min-[1400px]:hidden">{navActions.uploadShort}</span>
                <span className="hidden min-[1400px]:inline">{navActions.upload}</span>
              </Link>
              {user ? (
                <>
                  {/* Session 81.04 — CTA "Mein Depot" für eingeloggte Kunden.
                      Nur wenn Onboarding abgeschlossen (Admin muss Depot nicht sehen). */}
                  {user.role !== 'admin' && user.onboarding_completed && (
                    <Link
                      to="/mein-depot"
                      data-testid="nav-mein-depot-btn"
                      className={cn('shrink-0 rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-200', linkMuted)}
                    >
                      Mein Depot
                    </Link>
                  )}
                  <Link
                    to={userHomePath}
                    data-testid="nav-dashboard-btn"
                    className={cn('shrink-0 rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-200', linkMuted)}
                  >
                    {userHomeLabel}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    data-testid="nav-logout-btn"
                    className={cn('shrink-0 cursor-pointer rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-200', linkMuted)}
                  >
                    {navActions.logout}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    data-testid="nav-login-btn"
                    className={cn('shrink-0 rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-200', linkMuted)}
                  >
                    {navActions.login}
                  </Link>
                  <Link
                    to="/register"
                    data-testid="nav-register-btn"
                    className="group/cta inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-bank-primary px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_18px_-10px_rgb(var(--bank-primary)/0.8)] transition-[background-color,box-shadow] duration-200 hover:bg-bank-primary-hover hover:shadow-[0_10px_22px_-10px_rgb(var(--bank-primary)/0.9)]"
                  >
                    <span className="min-[1400px]:hidden">{navActions.registerShort}</span>
                    <span className="hidden min-[1400px]:inline">{navActions.register}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" strokeWidth={2} aria-hidden />
                  </Link>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Suche öffnen (Ctrl+K)"
                title="Suche (Ctrl+K)"
                className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-bank-border text-bank-text-muted transition-colors duration-200 hover:border-bank-primary/35 hover:text-bank-primary lg:inline-flex xl:h-auto xl:w-auto xl:gap-2 xl:px-3 xl:py-2"
              >
                <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                <span className="hidden min-[1400px]:inline text-[13px]">{navActions.search}</span>
                <kbd className="ml-0.5 hidden items-center gap-0.5 border border-bank-border bg-bank-surface-elev px-1.5 py-0.5 font-mono text-[10px] text-bank-text-muted min-[1400px]:inline-flex">
                  <span className="text-[9px]">⌘</span>K
                </kbd>
              </button>
              <div className="hidden shrink-0 lg:inline-flex">
                <ThemeToggle compact tone="light" />
              </div>
              {user && !hideAuthenticatedNavWidgets && <NotificationCenter chrome="light" />}
              {user && !hideAuthenticatedNavWidgets && <StockNotificationBell chrome="light" />}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex h-11 w-11 items-center justify-center text-bank-text-muted transition-colors hover:text-bank-text min-[1600px]:hidden"
                aria-label="Suche öffnen"
              >
                <Search className="h-[20px] w-[20px]" strokeWidth={1.32} />
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-11 w-11 items-center justify-center text-bank-text transition-colors hover:text-bank-primary min-[1600px]:hidden"
                data-testid="mobile-menu-toggle"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
                aria-label="Menü öffnen"
              >
                <Menu className="h-[22px] w-[22px]" strokeWidth={1.32} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[120] bg-bank-ink/50 backdrop-blur-[2px] min-[1600px]:hidden"
              aria-label="Menü schließen"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              id="mobile-nav-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-[130] flex w-full max-w-[min(100%,22rem)] flex-col bg-[#EAF7FF] shadow-editorial-lg min-[1600px]:hidden dark:bg-bank-surface"
            >
              <div className="flex items-center justify-between border-b border-bank-ink/10 px-6 py-4">
                <span className="text-lg font-semibold text-bank-ink">{navActions.menu}</span>
                <div className="flex items-center gap-2">
                  <ThemeToggle compact tone="light" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center text-bank-text-muted transition-colors hover:text-bank-text"
                    aria-label="Menü schließen"
                  >
                    <X className="h-5 w-5" strokeWidth={1.32} />
                  </button>
                </div>
              </div>

              <div
                className="flex-1 overflow-y-auto px-6 py-8"
                data-testid="mobile-menu"
              >
                {navGroups.map((group) => {
                  const GIcon = GROUP_ICON[group.id] || LayoutGrid;
                  return (
                  <div key={group.id} className="mb-8 last:mb-0">
                    <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-bank-ink">
                      <GIcon className="h-4 w-4 text-bank-primary" strokeWidth={1.7} aria-hidden />
                      {group.label}
                    </p>
                    <ul className="space-y-1 rounded-2xl bg-[#FFFFFF] p-2 shadow-[0_6px_20px_rgba(15,35,65,0.06)] dark:bg-bank-surface-elev">
                      {group.links.map((link) => {
                        const active = isNavLinkActive(link);
                        const LIcon = LINK_ICON[link.path] || ArrowRight;
                        return (
                          <li key={link.path}>
                            <Link
                              to={link.path}
                              data-testid={`nav-${link.name.toLowerCase().replace(/\s/g, '-')}`}
                              className={cn(
                                'flex min-h-[48px] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-bank-primary/50',
                                active ? 'bg-bank-primary/10 text-bank-primary' : link.accent ? 'text-bank-primary hover:bg-[#EAF7FF]' : 'text-bank-ink hover:bg-[#EAF7FF]',
                              )}
                            >
                              <LIcon className={cn('mt-0.5 h-4 w-4 shrink-0', active || link.accent ? 'text-bank-primary' : 'text-bank-ink/60')} strokeWidth={1.6} aria-hidden />
                              <span className="min-w-0">
                                <span className="block text-[15px] font-medium leading-tight">{link.name}</span>
                                {link.desc && <span className="mt-0.5 block text-[12px] text-bank-text-muted">{link.desc}</span>}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  );
                })}

                <div className="mb-8 mt-8">
                  <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-bank-ink">
                    <Newspaper className="h-4 w-4 text-bank-primary" strokeWidth={1.7} aria-hidden />
                    {newsLink.name}
                  </p>
                  <ul className="space-y-1 rounded-2xl bg-[#FFFFFF] p-2 shadow-[0_6px_20px_rgba(15,35,65,0.06)] dark:bg-bank-surface-elev">
                    <li>
                      <Link to="/" data-testid="nav-home-mobile" className={cn('flex min-h-[48px] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors', location.pathname === '/' ? 'bg-bank-primary/10 text-bank-primary' : 'text-bank-ink hover:bg-[#EAF7FF]')}>
                        <Home className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden />
                        <span><span className="block text-[15px] font-medium leading-tight">Startseite</span>
                        <span className="mt-0.5 block text-[12px] text-bank-text-muted">Zurück zur Hauptseite</span></span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to={newsLink.path}
                        data-testid="nav-news"
                        className={cn('flex min-h-[48px] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors', isNavLinkActive(newsLink) ? 'bg-bank-primary/10 text-bank-primary' : 'text-bank-ink hover:bg-[#EAF7FF]')}
                      >
                        <Newspaper className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden />
                        <span><span className="block text-[15px] font-medium leading-tight">{newsLink.name}</span>
                        <span className="mt-0.5 block text-[12px] text-bank-text-muted">{newsLink.desc}</span></span>
                      </Link>
                    </li>
                    <li>
                      <Link to="/nachhaltige-aktien" data-testid="nav-nachhaltige-aktien-mobile" className={cn('flex min-h-[48px] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors', location.pathname.startsWith('/nachhaltige-aktien') ? 'bg-bank-primary/10 text-bank-primary' : 'text-bank-ink hover:bg-[#EAF7FF]')}>
                        <Leaf className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden />
                        <span><span className="block text-[15px] font-medium leading-tight">Nachhaltige Aktien</span>
                        <span className="mt-0.5 block text-[12px] text-bank-text-muted">Zukunftsbranchen &amp; Anfrage</span></span>
                      </Link>
                    </li>
                    {careerVisible && (
                      <li>
                        <Link to="/karriere" data-testid="nav-karriere-mobile" className={cn('flex min-h-[48px] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors', location.pathname.startsWith('/karriere') ? 'bg-bank-primary/10 text-bank-primary' : 'text-bank-ink hover:bg-[#EAF7FF]')}>
                          <Briefcase className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden />
                          <span><span className="block text-[15px] font-medium leading-tight">Karriere</span>
                          <span className="mt-0.5 block text-[12px] text-bank-text-muted">Stellenangebote bei Essence Invest</span></span>
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="mt-4 border-t border-bank-ink/10 pt-8">
                  <Link
                    to="/formular"
                    className="mb-3 flex cursor-pointer items-center justify-center gap-2 rounded-md bg-bank-signature py-3 text-[13px] font-semibold text-white transition-colors hover:bg-bank-signature-hover"
                  >
                    <FileText className="h-4 w-4" strokeWidth={1.5} />
                    {navActions.formular}
                  </Link>
                  <Link
                    to="/dokument-upload"
                    data-testid="nav-dokument-upload-btn-mobile"
                    className="mb-3 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-bank-border py-3 text-[13px] font-medium text-bank-text transition-colors hover:border-bank-primary/30 hover:text-bank-primary"
                  >
                    <Upload className="h-4 w-4" strokeWidth={1.5} />
                    {navActions.upload}
                  </Link>
                  {user ? (
                    <div className="flex flex-col gap-2">
                      <Link
                        to={userHomePath}
                        className="rounded-md border border-bank-border py-3 text-center text-[13px] font-medium text-bank-text transition-colors hover:border-bank-primary/30"
                      >
                        {userHomeLabel}
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="cursor-pointer py-3 text-center text-[13px] text-bank-text-muted transition-colors hover:text-bank-text"
                      >
                        {navActions.logout}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <Link
                        to="/register"
                        data-testid="nav-register-btn"
                        className="flex items-center justify-center gap-2 rounded-full bg-bank-primary py-3 text-center text-[14px] font-semibold text-white transition-colors hover:bg-bank-primary-hover"
                      >
                        {navActions.register}
                        <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden />
                      </Link>
                      <Link
                        to="/login"
                        data-testid="nav-login-btn"
                        className="py-3 text-center text-[14px] font-medium text-bank-text-muted transition-colors hover:text-bank-text"
                      >
                        {navActions.login}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
};

export default Navigation;
