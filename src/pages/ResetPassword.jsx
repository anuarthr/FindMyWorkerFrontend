/**
 * Página de confirmación de reseteo de contraseña
 * Permite elegir una contraseña nueva con el enlace recibido por correo
 * @module pages/ResetPassword
 */

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { confirmPasswordReset } from '../api/users';
import AuthLayout from '../components/forms/AuthLayout';
import NewPasswordFields from '../components/forms/NewPasswordFields';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useFormErrors } from '../hooks/useFormErrors';
import { readApiErrors } from '../utils/formErrors';

const ResetPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  // El enlace del correo trae el usuario codificado (uid) y el token.
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  const [linkValid, setLinkValid] = useState(Boolean(uid && token));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({ new_password: '', confirm_password: '' });

  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const hasErrors = showErrors({
      new_password: formData.new_password.length < 8 && t('changePassword.minLength'),
      confirm_password: formData.new_password !== formData.confirm_password && t('changePassword.passwordsMismatch'),
    });
    if (hasErrors) return;

    setLoading(true);
    try {
      await confirmPasswordReset({ uid, token, ...formData });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      console.error('Error confirmando reset:', err);
      // 400 con detail = enlace inválido, ya usado o vencido
      if (err.response?.status === 400 && err.response.data?.detail) {
        setLinkValid(false);
        return;
      }
      const { fields, general } = readApiErrors(
        err,
        ['new_password', 'confirm_password'],
        err.response ? t('resetPassword.error') : t('errors.network'),
      );
      setError(general);
      setTimeout(() => showErrors(fields));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout title={t('resetPassword.successTitle')} subtitle={t('resetPassword.successMessage')}>
        <Button to="/login" className="w-full min-h-12">{t('resetPassword.goToLogin')}</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t('resetPassword.title')}>
      {linkValid ? (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <NewPasswordFields values={formData} errors={errors} onChange={handleChange} disabled={loading} />
          <Button type="submit" className="w-full min-h-12" loading={loading}>
            {loading ? t('common.saving') : t('resetPassword.resetButton')}
          </Button>
        </form>
      ) : (
        <div className="space-y-5">
          <Alert>{t('resetPassword.noToken')}</Alert>
          <Button to="/forgot-password" className="w-full min-h-12">{t('resetPassword.requestNew')}</Button>
        </div>
      )}
      <Link to="/login" className="mt-4 inline-flex items-center min-h-11 text-primary font-semibold hover:underline">
        {t('resetPassword.backToLogin')}
      </Link>
    </AuthLayout>
  );
};

export default ResetPassword;
