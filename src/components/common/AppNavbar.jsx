import { useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, User, Lock, ChevronDown, CircleQuestionMark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useAgentOn } from '../../hooks/useAgentOn';
import { useDropdown } from '../../hooks/useDropdown';
import { isPlatformAdmin } from '../../utils/roles';
import ChatInbox from '../chat/ChatInbox';
import LanguageSwitcher from './LanguageSwitcher';

const ITEM = 'w-full flex items-center gap-3 min-h-11 px-4 text-sm text-left hover:bg-neutral-light/50 transition-colors';

/** Menú de la cuenta: perfil, contraseña, ayuda y cerrar sesión */
const UserMenu = ({ user, onLogout, roleLabel }) => {
  const { t } = useTranslation();
  const { isOpen, toggle, close, containerRef, buttonRef } = useDropdown();

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={t('navbar.userMenu')}
        className="flex items-center gap-2 min-h-11 min-w-11 px-1.5 md:px-3 rounded-lg text-sm font-semibold text-neutral-dark hover:bg-neutral-light/50 transition-colors"
      >
        {/* En el teléfono no cabe el nombre: la inicial dice de quién es el menú */}
        <span className="md:hidden w-8 h-8 rounded-full bg-neutral-light font-bold flex items-center justify-center" aria-hidden="true">
          {(user?.first_name || '?').charAt(0).toUpperCase()}
        </span>
        <span className="hidden md:inline">{user?.first_name}</span>
        <ChevronDown size={16} className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-surface rounded-xl shadow-lg border border-line overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-line">
            <p className="text-sm font-semibold text-neutral-dark">{user?.first_name} {user?.last_name}</p>
            <p className="text-sm text-muted break-all">{user?.email}</p>
            <p className="text-sm text-muted">{roleLabel}</p>
          </div>
          <div className="py-1">
            <Link to="/profile" onClick={close} className={`${ITEM} text-neutral-dark`}>
              <User size={16} aria-hidden="true" />
              {t('userProfile.title')}
            </Link>
            <Link to="/change-password" onClick={close} className={`${ITEM} text-neutral-dark`}>
              <Lock size={16} aria-hidden="true" />
              {t('changePassword.title')}
            </Link>
            <Link to="/help" onClick={close} className={`${ITEM} text-neutral-dark`}>
              <CircleQuestionMark size={16} aria-hidden="true" />
              {t('help.menu')}
            </Link>
          </div>
          <div className="border-t border-line py-1">
            <button type="button" onClick={onLogout} className={`${ITEM} text-red-700`}>
              <LogOut size={16} aria-hidden="true" />
              {t('navbar.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const HOME = ['/dashboard', 'navbar.home'];

/** A dónde puede ir cada quien, con el nombre de cada sitio */
const sectionsFor = (user, hasAssistant) => {
  if (isPlatformAdmin(user)) {
    return [
      ['/admin', 'navbar.home'],
      ['/admin/dashboard', 'navbar.metrics'],
      ['/admin/ai-evaluations', 'navbar.evaluations'],
      ['/admin/ai-quality', 'navbar.quality'],
      ['/admin/ai-gateway', 'navbar.models'],
      ['/admin/ai-traces', 'navbar.traces'],
    ];
  }
  if (user?.role === 'WORKER') {
    return [
      HOME,
      ['/orders', 'workerOrders.title'],
      ['/worker/portfolio', 'workerHome.myPortfolio'],
      ['/profile/edit', 'navbar.profile'],
    ];
  }
  return [
    HOME,
    ['/search-workers', 'navbar.search'],
    ...(hasAssistant ? [['/assistant', 'navbar.assistant']] : []),
    ['/orders', 'clientOrders.title'],
  ];
};

/** Enlaces a las secciones, con la actual marcada */
const Sections = ({ sections, className = '' }) => {
  const { t } = useTranslation();
  const navRef = useRef(null);

  // En el teléfono pueden no caber todas: la actual tiene que quedar a la vista
  useEffect(() => {
    const nav = navRef.current;
    const current = nav.querySelector('[aria-current="page"]');
    if (current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [sections.length]);

  return (
    <nav ref={navRef} aria-label={t('navbar.sections')} className={className}>
      {sections.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/admin'}
          // El marco del foco va por dentro: la fila que se desplaza cortaría lo que se salga
          className="flex h-12 shrink-0 items-center border-b-2 border-transparent px-3 text-sm font-semibold whitespace-nowrap text-muted -outline-offset-2 transition-colors hover:text-neutral-dark aria-[current=page]:border-primary aria-[current=page]:text-neutral-dark lg:h-16"
        >
          {t(label)}
        </NavLink>
      ))}
    </nav>
  );
};

/**
 * Barra superior de todas las pantallas con sesión: logo, secciones, mensajes, idioma y menú de
 * la cuenta. Por debajo de 1024 px las secciones van en una segunda fila, que no se queda fija.
 */
const AppNavbar = () => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const hasAssistant = useAgentOn(user?.role === 'CLIENT');
  const sections = sectionsFor(user, hasAssistant);
  const homeHref = sections[0][0];
  const roleLabel = isPlatformAdmin(user) ? t('common.role_ADMIN') : t(`common.role_${user?.role}`);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const bar = (
    // Con un menú abierto pasa por encima del panel del chat (z-50), que si no lo taparía
    <header className="bg-surface border-b border-line sticky top-0 z-40 has-aria-expanded:z-60">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link to={homeHref} className="flex items-center gap-2.5 min-h-11 min-w-11 hover:opacity-80 transition-opacity">
          <img src="/logo.png" alt="FindMyWorker" className="h-9 w-auto" />
          <span className="font-bold text-xl text-neutral-dark hidden sm:block" aria-hidden="true">
            FindMy<span className="text-primary">Worker</span>
          </span>
        </Link>

        <Sections sections={sections} className="hidden lg:flex" />

        <div className="flex items-center gap-1 sm:gap-2">
          <ChatInbox />
          <LanguageSwitcher />
          <UserMenu user={user} onLogout={handleLogout} roleLabel={roleLabel} />
        </div>
      </div>
    </header>
  );

  return (
    <>
      {bar}
      <Sections sections={sections} className="flex overflow-x-auto border-b border-line bg-surface px-1 sm:px-4 lg:hidden" />
    </>
  );
};

export default AppNavbar;
