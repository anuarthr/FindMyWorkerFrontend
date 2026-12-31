import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaGithub } from 'react-icons/fa';
import { REPOSITORIES } from '../../config/constants';

const LINK = 'inline-flex items-center min-h-11 text-white/85 hover:text-white hover:underline underline-offset-4';

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-neutral-dark text-white text-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-x-8 gap-y-4">
        <div>
          <p className="text-base font-semibold">{t('footer.tagline')}</p>
          <p className="text-white/85">© {new Date().getFullYear()} FindMyWorker. {t('footer.rights')}</p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-6" aria-label={t('footer.platform')}>
          <Link to="/demo" className={LINK}>{t('footer.demo')}</Link>
          <Link to="/login" className={LINK}>{t('footer.login')}</Link>
          <Link to="/register" className={LINK}>{t('footer.register')}</Link>
          {['backend', 'web'].map((name) => (
            <a key={name} href={REPOSITORIES[name]} target="_blank" rel="noopener noreferrer" className={`${LINK} gap-2`}>
              <FaGithub size={18} aria-hidden="true" />
              {t(`footer.code_${name}`)}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
