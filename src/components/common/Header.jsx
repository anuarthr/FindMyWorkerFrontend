import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import LanguageSwitcher from './LanguageSwitcher';

// Secciones de la portada: en las demás pantallas no hay adónde bajar
const SECTIONS = [
  { href: '#how-it-works', label: 'header.howItWorks' },
  { href: '#ai', label: 'header.ai' },
];

/** Barra superior pública: inicio, acceso y registro, o el panel de quien ya tiene la sesión abierta */
export default function Header() {
  const { t } = useTranslation();
  const { isAuthenticated, loading } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const sections = pathname === '/' && SECTIONS.map(({ href, label }) => (
    <a
      key={href}
      href={href}
      onClick={closeMenu}
      className="inline-flex items-center min-h-11 md:px-3 text-sm font-semibold text-neutral-dark hover:text-primary transition-colors"
    >
      {t(label)}
    </a>
  ));

  // `loading`: hay una sesión guardada y se está comprobando
  const account = isAuthenticated || loading
    ? [{ to: '/dashboard', variant: 'secondary', label: 'header.dashboard' }]
    : [
      { to: '/login', variant: 'quiet', label: 'header.login' },
      { to: '/register', variant: 'secondary', label: 'header.register' },
    ];

  return (
    <header className="w-full bg-surface border-b border-line sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 min-h-11 shrink-0 hover:opacity-80 transition-opacity">
          <img src="/logo.png" alt="FindMyWorker" className="h-9 w-auto" />
          <span className="font-bold text-xl text-neutral-dark hidden sm:block" aria-hidden="true">
            FindMy<span className="text-primary">Worker</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-2">
          {sections}
          <LanguageSwitcher className="mx-2" />
          {account.map(({ to, variant, label }) => (
            <Button key={to} to={to} variant={variant} className="px-4 text-sm">{t(label)}</Button>
          ))}
        </div>

        <button
          type="button"
          className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg text-neutral-dark hover:bg-neutral-light/50 transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? t('header.closeMenu') : t('header.openMenu')}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-line px-4 pt-2 pb-4 flex flex-col gap-3">
          <div className="flex items-start justify-between">
            <nav className="flex flex-col" aria-label={t('header.sections')}>{sections}</nav>
            <LanguageSwitcher />
          </div>
          {account.map(({ to, variant, label }) => (
            <Button key={to} to={to} variant={variant} onClick={closeMenu}>{t(label)}</Button>
          ))}
        </div>
      )}
    </header>
  );
}
