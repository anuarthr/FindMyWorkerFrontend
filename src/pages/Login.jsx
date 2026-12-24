/**
 * Página de inicio de sesión
 * Permite a los usuarios autenticarse con email y contraseña
 * @module pages/Login
 */

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Copy, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/forms/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { PasswordInput, TextInput } from '../components/ui/Field';
import { useFormErrors } from '../hooks/useFormErrors';
import { isEmail } from '../utils/formErrors';

/**
 * Credenciales demo cargadas en el backend (seed_demo) para que un
 * reclutador pueda probar la app sin registrarse. Mismo password para
 * todas: son cuentas marcadas como demo, que no pueden cambiar su
 * contraseña ni entrar al admin de Django. El admin demo es staff pero
 * no superusuario. Nunca pongas aquí credenciales de una cuenta real:
 * todo lo que está en este fichero se publica en el JavaScript.
 */
const DEMO_PASSWORD = 'Demo1234!';
const DEMO_USERS = [
  { roleKey: 'client', email: 'demo_cliente@findmyworker.com' },
  { roleKey: 'plumber', email: 'carlos.plomero@findmyworker.com' },
  { roleKey: 'electrician', email: 'lucia.electricista@findmyworker.com' },
  { roleKey: 'painter', email: 'miguel.pintor@findmyworker.com' },
  { roleKey: 'admin', email: 'demo_admin@findmyworker.com' },
];

/**
 * Cuentas de ejemplo: cada fila entra directamente con esa cuenta
 * @param {string|null} pendingEmail - Cuenta con la que se está entrando
 */
const DemoAccounts = ({ onEnter, pendingEmail, disabled }) => {
  const { t } = useTranslation();

  const copyCredentials = async (email) => {
    try {
      await navigator.clipboard.writeText(`${email} / ${DEMO_PASSWORD}`);
      toast.success(t('auth.demoCopied'));
    } catch {
      toast.error(t('auth.demoCopyFailed'));
    }
  };

  return (
    <aside className="md:pt-8">
      <h2 className="text-lg font-bold text-neutral-dark">{t('auth.demoTitle')}</h2>
      <p className="text-sm text-muted mt-1">{t('auth.demoSubtitle')}</p>
      <ul className="mt-4 border-y border-line divide-y divide-line">
        {DEMO_USERS.map(({ roleKey, email }) => (
          <li key={email} className="flex items-center">
            <button
              type="button"
              onClick={() => onEnter(email)}
              disabled={disabled}
              className="group flex-1 min-w-0 min-h-14 py-2 flex items-center gap-3 text-left disabled:cursor-not-allowed"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-neutral-dark group-enabled:group-hover:text-primary transition-colors">
                  {t(`auth.demoRole_${roleKey}`)}
                </span>
                <span className="block text-sm text-muted truncate">{email}</span>
              </span>
              {pendingEmail === email
                ? <Loader2 size={18} className="shrink-0 animate-spin text-primary" aria-hidden="true" />
                : <ArrowRight size={18} className="shrink-0 text-muted group-enabled:group-hover:text-primary transition-colors" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => copyCredentials(email)}
              aria-label={`${t('auth.demoCopy')}: ${t(`auth.demoRole_${roleKey}`)}`}
              title={t('auth.demoCopy')}
              className="w-11 h-11 shrink-0 flex items-center justify-center text-muted hover:text-primary transition-colors"
            >
              <Copy size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted mt-3">
        {t('auth.demoPasswordHint')} <code className="text-neutral-dark">{DEMO_PASSWORD}</code>
      </p>
    </aside>
  );
};

/**
 * Componente de página de Login
 * Maneja autenticación de usuarios y redirección al dashboard
 */
const Login = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();

  // El registro manda aquí el correo recién creado para no escribirlo otra vez
  const [formData, setFormData] = useState({ email: location.state?.email || '', password: '' });
  const [error, setError] = useState('');
  // Correo con el que se está entrando: dice qué botón enseña la espera
  const [pending, setPending] = useState(null);
  const loading = pending !== null;

  const enter = async (email, password, source) => {
    setError('');
    setPending(source);
    try {
      const res = await login(email, password);
      if (res.success) {
        navigate('/dashboard');
        return;
      }
      if (res.error === 'NETWORK') setError(t('errors.network'));
      else if (res.error === 'THROTTLED') setError(t('auth.tooManyAttempts', { count: res.minutes }));
      else setError(res.error === 'Credenciales inválidas' ? t('auth.invalidCredentials') : res.error);
    } finally {
      setPending(null);
    }
  };

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const email = formData.email.trim();
    const hasErrors = showErrors({
      email: (!email && t('auth.emailRequired')) || (!isEmail(email) && t('auth.emailInvalid')),
      password: !formData.password && t('auth.passwordRequired'),
    });
    if (!hasErrors) enter(email, formData.password, 'form');
  };

  /** Rellena el formulario, para que se vea con qué cuenta se entra, y entra */
  const enterAsDemo = (email) => {
    setFormData({ email, password: DEMO_PASSWORD });
    showErrors({});
    enter(email, DEMO_PASSWORD, email);
  };

  return (
    <AuthLayout
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      aside={<DemoAccounts onEnter={enterAsDemo} pendingEmail={pending} disabled={loading} />}
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <TextInput
          type="email"
          name="email"
          label={t('auth.emailLabel')}
          error={errors.email}
          value={formData.email}
          onChange={handleChange}
          autoComplete="username"
          disabled={loading}
        />
        <div>
          <PasswordInput
            name="password"
            label={t('auth.passwordLabel')}
            error={errors.password}
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            disabled={loading}
          />
          <Link to="/forgot-password" className="inline-flex items-center min-h-11 text-sm font-medium text-primary hover:underline">
            {t('auth.forgotPassword')}
          </Link>
        </div>
        <Button type="submit" className="w-full min-h-12" loading={pending === 'form'} disabled={loading}>
          {t('auth.loginBtn')}
        </Button>
      </form>

      <p className="mt-4 text-muted">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="inline-flex items-center min-h-11 text-primary font-semibold hover:underline">
          {t('auth.registerLink')}
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
