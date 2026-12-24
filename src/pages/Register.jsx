/**
 * Página de registro de nuevos usuarios
 * Permite crear cuentas de Cliente o Trabajador
 * @module pages/Register
 */

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import AuthLayout from '../components/forms/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { PasswordInput, TextInput } from '../components/ui/Field';
import { useFormErrors } from '../hooks/useFormErrors';
import { isEmail, readApiErrors } from '../utils/formErrors';
import { minutesToWait } from '../utils/requestFailure';

const ROLES = [
  { value: 'CLIENT', label: 'auth.roleClient', description: 'auth.roleClientDesc' },
  { value: 'WORKER', label: 'auth.roleWorker', description: 'auth.roleWorkerDesc' },
];

/** Tipo de cuenta. Son botones de radio de verdad: se recorren con las flechas. */
const RoleChoice = ({ value, onChange, disabled }) => {
  const { t } = useTranslation();

  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold text-neutral-dark mb-1.5">{t('auth.selectRole')}</legend>
      <div className="grid grid-cols-2 gap-3">
        {ROLES.map((role) => (
          <label
            key={role.value}
            className="flex flex-col rounded-lg border border-line-strong px-3.5 py-3 cursor-pointer transition-colors hover:border-neutral-dark has-checked:border-primary has-checked:bg-primary/5 has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name="role"
              value={role.value}
              checked={value === role.value}
              onChange={onChange}
              className="sr-only"
            />
            <span className="font-semibold text-neutral-dark">{t(role.label)}</span>
            <span className="text-sm text-muted leading-snug mt-0.5">{t(role.description)}</span>
          </label>
        ))}
      </div>
      <p className="text-sm text-muted mt-1.5">{t('auth.roleCompanySoon')}</p>
    </fieldset>
  );
};

/**
 * Componente de registro de usuarios
 * `?role=CLIENT|WORKER` llega desde la portada con el tipo de cuenta elegido
 */
const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: searchParams.get('role') === 'WORKER' ? 'WORKER' : 'CLIENT',
  });

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const email = formData.email.trim();
    const hasErrors = showErrors({
      first_name: !formData.first_name.trim() && t('auth.nameRequired'),
      last_name: !formData.last_name.trim() && t('auth.lastNameRequired'),
      email: (!email && t('auth.emailRequired')) || (!isEmail(email) && t('auth.emailInvalid')),
      password: formData.password.length < 8 && t('changePassword.minLength'),
    });
    if (hasErrors) return;

    setLoading(true);
    try {
      await api.post('auth/register/', { ...formData, email });
      setSuccess(true);
      setTimeout(() => navigate('/login', { state: { email } }), 2000);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 429) {
        setError(t('auth.tooManyRegistrations', { count: minutesToWait(err) }));
        return;
      }
      const { fields, general } = readApiErrors(
        err,
        ['first_name', 'last_name', 'email', 'password'],
        err.response ? t('auth.registerError') : t('errors.network'),
      );
      setError(general);
      // Los campos siguen desactivados hasta el próximo pintado: el foco va después
      setTimeout(() => showErrors(fields));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      {success ? (
        <Alert tone="success" title={t('auth.registerSuccess')}>{t('auth.redirecting')}</Alert>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <RoleChoice value={formData.role} onChange={handleChange} disabled={loading} />
          <div className="grid sm:grid-cols-2 gap-x-3 gap-y-5">
            <TextInput
              name="first_name"
              label={t('auth.nameLabel')}
              error={errors.first_name}
              value={formData.first_name}
              onChange={handleChange}
              autoComplete="given-name"
              disabled={loading}
            />
            <TextInput
              name="last_name"
              label={t('auth.lastNameLabel')}
              error={errors.last_name}
              value={formData.last_name}
              onChange={handleChange}
              autoComplete="family-name"
              disabled={loading}
            />
          </div>
          <TextInput
            type="email"
            name="email"
            label={t('auth.emailLabel')}
            error={errors.email}
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            disabled={loading}
          />
          <PasswordInput
            name="password"
            label={t('auth.passwordLabel')}
            hint={t('auth.passwordHint')}
            error={errors.password}
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
            disabled={loading}
          />
          <Button type="submit" className="w-full min-h-12" loading={loading}>
            {loading ? t('auth.creatingAccountBtn') : t('auth.createAccountBtn')}
          </Button>
        </form>
      )}

      <p className="mt-4 text-muted">
        {t('auth.alreadyHaveAccount')}{' '}
        <Link to="/login" className="inline-flex items-center min-h-11 text-primary font-semibold hover:underline">
          {t('auth.loginLink')}
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
