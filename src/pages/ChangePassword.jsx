/**
 * Página de cambio de contraseña
 * Al terminar cierra la sesión: hay que volver a entrar con la contraseña nueva
 * @module pages/ChangePassword
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { changePassword } from '../api/users';
import NewPasswordFields from '../components/forms/NewPasswordFields';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { PasswordInput } from '../components/ui/Field';
import { Page, PageHeader } from '../components/ui/Page';
import { useFormErrors } from '../hooks/useFormErrors';
import { readApiErrors } from '../utils/formErrors';

const ChangePassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({ old_password: '', new_password: '', confirm_password: '' });

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const hasErrors = showErrors({
      old_password: !formData.old_password && t('changePassword.currentRequired'),
      new_password: formData.new_password.length < 8 && t('changePassword.minLength'),
      confirm_password: formData.new_password !== formData.confirm_password && t('changePassword.passwordsMismatch'),
    });
    if (hasErrors) return;

    setLoading(true);
    try {
      await changePassword(formData);
      setSuccess(true);
      setTimeout(() => {
        logout();
        navigate('/');
      }, 2000);
    } catch (err) {
      console.error('Error cambiando contraseña:', err);
      // Las cuentas demo comparten una contraseña pública: el backend
      // responde 403 para que nadie la cambie y deje fuera a los demás.
      if (err.response?.status === 403) {
        setError(t('changePassword.demoAccount'));
        return;
      }
      const { fields, general } = readApiErrors(
        err,
        ['old_password', 'new_password', 'confirm_password'],
        err.response ? t('changePassword.error') : t('errors.network'),
      );
      setError(general);
      setTimeout(() => showErrors(fields));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page width="narrow">
      <PageHeader title={t('changePassword.title')} subtitle={t('changePassword.logoutNote')} />

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="bg-surface rounded-xl border border-line p-4 sm:p-8">
        <div className="space-y-5">
          {error && <Alert>{error}</Alert>}
          {success && (
            <Alert tone="success" title={t('changePassword.success')}>{t('changePassword.redirecting')}</Alert>
          )}
          <PasswordInput
            name="old_password"
            label={t('changePassword.currentPassword')}
            error={errors.old_password}
            value={formData.old_password}
            onChange={handleChange}
            autoComplete="current-password"
            disabled={loading || success}
          />
          <NewPasswordFields values={formData} errors={errors} onChange={handleChange} disabled={loading || success} />
          <Button type="submit" className="w-full sm:w-auto" loading={loading} disabled={success}>
            {loading ? t('common.saving') : t('changePassword.changeButton')}
          </Button>
        </div>
      </form>
    </Page>
  );
};

export default ChangePassword;
