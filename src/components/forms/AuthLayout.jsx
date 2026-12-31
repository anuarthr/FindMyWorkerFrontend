import { Link } from 'react-router-dom';
import LanguageSwitcher from '../common/LanguageSwitcher';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

/**
 * Pantallas de acceso (entrar, crear cuenta, recuperar contraseña): la marca, que
 * lleva al inicio, el idioma y una hoja con el formulario.
 * @param {React.ReactNode} [aside] - Segunda columna en escritorio; en el teléfono va debajo
 */
const AuthLayout = ({ title, subtitle, aside, children }) => {
  useDocumentTitle(title);

  return (
    <div className="min-h-screen bg-page">
      <header className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 min-h-11">
          <img src="/logo.png" alt="" className="h-9 w-auto" />
          <span className="font-bold text-xl text-neutral-dark">
            FindMy<span className="text-primary">Worker</span>
          </span>
        </Link>
        <LanguageSwitcher />
      </header>

      <main className={`mx-auto px-4 pt-4 sm:pt-10 pb-16 grid gap-10 ${aside ? 'max-w-md md:max-w-4xl md:grid-cols-[minmax(0,1fr)_20rem] md:gap-14' : 'max-w-md'}`}>
        <div className="bg-surface rounded-xl border border-line p-5 sm:p-8 self-start">
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-dark">{title}</h1>
          {subtitle && <p className="text-muted mt-1.5">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {aside}
      </main>
    </div>
  );
};

export default AuthLayout;
