/**
 * Página de solicitud de recuperación de contraseña
 * Permite a usuarios solicitar un enlace para elegir otra contraseña
 * @module pages/ForgotPassword
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { requestPasswordReset } from '../api/users';
import AuthLayout from '../components/forms/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { TextInput } from '../components/ui/Field';
import { useFormErrors } from '../hooks/useFormErrors';
import { isEmail } from '../utils/formErrors';

const ForgotPassword = () => {
  const { t } = useTranslation();
  const { errors, showErrors, clearError, formRef } = useFormErrors();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  /**
   * El enlace llega por correo (en local, el backend lo imprime en su consola);
   * la respuesta del API nunca trae el token.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    const address = email.trim();
    const hasErrors = showErrors({
      email: (!address && t('auth.emailRequired')) || (!isEmail(address) && t('auth.emailInvalid')),
    });
    if (hasErrors) return;

    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(address);
      setSuccess(true);
    } catch (err) {
      console.error('Error solicitando reset:', err);
      // Si el servidor contesta un error, la pantalla es la misma que si todo fue bien, para
      // no revelar si el correo existe. Si no contesta, no se envió nada y hay que decirlo.
      if (err.response) setSuccess(true);
      else setError(t('errors.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={success ? t('forgotPassword.successTitle') : t('forgotPassword.title')}
      subtitle={success ? t('forgotPassword.successMessage') : t('forgotPassword.subtitle')}
    >
      {success ? (
        <p className="text-muted" role="status">{t('forgotPassword.checkSpam')}</p>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <TextInput
            type="email"
            name="email"
            label={t('forgotPassword.emailLabel')}
            error={errors.email}
            value={email}
            onChange={(event) => { setEmail(event.target.value); clearError('email'); }}
            autoComplete="email"
            disabled={loading}
          />
          <Button type="submit" className="w-full min-h-12" loading={loading}>
            {loading ? t('common.sending') : t('forgotPassword.sendButton')}
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-4 inline-flex items-center min-h-11 text-primary font-semibold hover:underline">
        {t('forgotPassword.backToLogin')}
      </Link>
    </AuthLayout>
  );
};

export default ForgotPassword;
