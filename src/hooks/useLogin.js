import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { wakeBackend } from '../api/axios';
import { useAuth } from '../context/AuthContext';

/**
 * Entrar con una cuenta y pasar al panel, desde el formulario o desde una cuenta de ejemplo.
 * @returns {{enter: Function, pending: string|null, error: string}} enter(correo, contraseña, origen);
 *   `pending` es el origen por el que se está entrando: dice qué botón enseña la espera
 */
export const useLogin = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);

  const enter = async (email, password, source) => {
    setError('');
    setPending(source);
    // El panel llega mientras contesta el servidor; si falla, lo pide otra vez al abrirse
    import('../pages/Dashboard').catch(() => {});
    try {
      // La espera la explica la propia pantalla (ServerWait), sin el aviso general encima
      if (!(await wakeBackend())) {
        setError(`${t('serverWait.downTitle')}. ${t('serverWait.downText')}`);
        return;
      }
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

  return { enter, pending, error };
};
