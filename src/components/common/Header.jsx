import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import Button from '../ui/Button';
import LanguageSwitcher from './LanguageSwitcher';

/** Barra superior pública: inicio, acceso y registro */
export default function Header() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  // «Cómo funciona» es una sección de la portada: en las demás pantallas no hay adónde bajar
  const howItWorks = pathname === '/' && (
    <a
      href="#how-it-works"
      onClick={closeMenu}
      className="inline-flex items-center min-h-11 md:px-3 text-sm font-semibold text-neutral-dark hover:text-primary transition-colors"
    >
      {t('header.howItWorks')}
    </a>
  );

  return (
    <header className="w-full bg-surface border-b border-line sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 min-h-11 shrink-0 hover:opacity-80 transition-opacity">
          <img src="/FindMyWorkerLogoVects.png" alt="FindMyWorker" className="h-9 w-auto" />
          <span className="font-bold text-xl text-neutral-dark hidden sm:block" aria-hidden="true">
            FindMy<span className="text-primary">Worker</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-2">
          {howItWorks}
          <LanguageSwitcher className="mr-2" />
          <Button to="/login" variant="secondary" className="px-4 text-sm">{t('header.login')}</Button>
          <Button to="/register" className="px-4 text-sm">{t('header.register')}</Button>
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
          <div className="flex items-center justify-between">
            {howItWorks || <span />}
            <LanguageSwitcher />
          </div>
          <Button to="/login" variant="secondary" onClick={closeMenu}>{t('header.login')}</Button>
          <Button to="/register" onClick={closeMenu}>{t('header.register')}</Button>
        </div>
      )}
    </header>
  );
}
