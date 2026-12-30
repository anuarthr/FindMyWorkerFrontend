import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import AppNavbar from '../common/AppNavbar';
import Header from '../common/Header';
import Loading from './Loading';

const WIDTHS = { form: 'max-w-4xl', page: 'max-w-6xl', narrow: 'max-w-xl' };

/** Pantalla de la aplicación: barra superior y contenido. Sin sesión, la barra es la pública. */
export const Page = ({ width = 'page', className = '', children }) => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-page">
      {isAuthenticated ? <AppNavbar /> : <Header />}
      <main className={`${WIDTHS[width]} mx-auto px-4 pt-4 sm:pt-6 pb-16 ${className}`}>{children}</main>
    </div>
  );
};

/** Enlace de volver, título (también el de la pestaña) y acciones de la pantalla */
export const PageHeader = ({ title, subtitle, backTo = '/dashboard', backLabel, actions }) => {
  const { t } = useTranslation();
  useDocumentTitle(title);

  return (
    <header className="mb-6 sm:mb-8">
      {backTo && (
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-muted hover:text-primary transition-colors"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {backLabel || t('common.backToDashboard')}
        </Link>
      )}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark break-words">{title}</h1>
          {subtitle && <p className="text-muted mt-1 max-w-prose">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3 shrink-0">{actions}</div>}
      </div>
    </header>
  );
};

/** Hoja de un formulario largo: las secciones van dentro, separadas por una línea */
export const FormSheet = ({ children }) => (
  <div className="bg-surface rounded-xl border border-line px-4 sm:px-8 divide-y divide-line">{children}</div>
);

/** Sección de formulario: en escritorio, de qué va a la izquierda y los campos a la derecha */
export const FormSection = ({ title, description, children }) => (
  <section className="py-6 sm:py-8 grid gap-x-10 gap-y-5 md:grid-cols-[14rem_minmax(0,1fr)]">
    <div>
      <h2 className="text-lg font-bold text-neutral-dark">{title}</h2>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
    </div>
    <div className="space-y-5 min-w-0">{children}</div>
  </section>
);

/** Pie de la hoja: el aviso del último intento y los botones, con el principal al final */
export const FormActions = ({ message, children }) => (
  <div className="py-4 sm:py-5 space-y-4">
    {message}
    <div className="flex flex-wrap justify-end gap-3 *:flex-1 sm:*:flex-none">{children}</div>
  </div>
);

/** Espera de una pantalla: la barra ya está y solo falta el contenido */
export const PageLoading = () => (
  <Page>
    <Loading className="py-24" />
  </Page>
);
