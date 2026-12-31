/**
 * Página de inicio de sesión
 * Permite a los usuarios autenticarse con email y contraseña
 * @module pages/Login
 */

import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import ServerWait from '../components/common/ServerWait';
import DemoAccounts from '../components/demo/DemoAccounts';
import AuthLayout from '../components/forms/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { PasswordInput, TextInput } from '../components/ui/Field';
import { DEMO_PASSWORD } from '../config/demoAccounts';
import { useFormErrors } from '../hooks/useFormErrors';
import { useLogin } from '../hooks/useLogin';
import { isEmail } from '../utils/formErrors';

/** Cuentas de ejemplo, con su correo y su contraseña a mano */
const DemoAside = ({ onEnter, pending, disabled }) => {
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
      <DemoAccounts
        className="mt-4 border-y border-line"
        onEnter={onEnter}
        pending={pending}
        disabled={disabled}
        detail={({ email }) => <span className="block text-sm text-muted truncate">{email}</span>}
        extra={({ key, email }) => (
          <button
            type="button"
            onClick={() => copyCredentials(email)}
            aria-label={`${t('auth.demoCopy')}: ${t(`auth.demoRole_${key}`)}`}
            title={t('auth.demoCopy')}
            className="w-11 h-11 shrink-0 flex items-center justify-center text-muted hover:text-primary transition-colors"
          >
            <Copy size={16} aria-hidden="true" />
          </button>
        )}
      />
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
  const { enter, pending, error } = useLogin();
  const location = useLocation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();

  // El registro manda aquí el correo recién creado para no escribirlo otra vez
  const [formData, setFormData] = useState({ email: location.state?.email || '', password: '' });
  const loading = pending !== null;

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
      aside={<DemoAside onEnter={enterAsDemo} pending={pending} disabled={loading} />}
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
        {pending === 'form' && <ServerWait>{t('serverWait.thenEnter')}</ServerWait>}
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
