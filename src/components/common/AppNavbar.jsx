import { useNavigate, Link } from 'react-router-dom';
import { LogOut, User, Lock, ChevronDown, CircleQuestionMark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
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

/**
 * Barra superior de todas las pantallas con sesión: logo, mensajes, idioma y
 * menú de la cuenta.
 */
const AppNavbar = ({ homeHref = '/dashboard' }) => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const roleLabel = isPlatformAdmin(user) ? t('common.role_ADMIN') : t(`common.role_${user?.role}`);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    // Con un menú abierto pasa por encima del panel del chat (z-50), que si no lo taparía
    <nav className="bg-surface border-b border-line sticky top-0 z-40 has-aria-expanded:z-60">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link to={homeHref} className="flex items-center gap-2.5 min-h-11 min-w-11 hover:opacity-80 transition-opacity">
          <img src="/FindMyWorkerLogoVects.png" alt="FindMyWorker" className="h-9 w-auto" />
          <span className="font-bold text-xl text-neutral-dark hidden sm:block" aria-hidden="true">
            FindMy<span className="text-primary">Worker</span>
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <ChatInbox />
          <LanguageSwitcher />
          <UserMenu user={user} onLogout={handleLogout} roleLabel={roleLabel} />
        </div>
      </div>
    </nav>
  );
};

export default AppNavbar;
