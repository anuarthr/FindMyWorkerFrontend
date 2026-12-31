import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Alert from '../../ui/Alert';
import Button from '../../ui/Button';
import { useAuth } from '../../../context/AuthContext';

const ERROR_KEYS = {
  403: 'adminDashboard.errors.forbidden',
  404: 'aiGateway.errors.notAvailable',
  429: 'adminDashboard.errors.tooManyRequests',
  network_error: 'adminDashboard.errors.networkError',
};

/**
 * Por qué no cargó un panel. Con la sesión vencida lleva a iniciarla otra vez, como los otros.
 * @param {string} [fallback] - Qué decir si el fallo no es de los conocidos; por defecto, lo de las trazas
 */
const LoadError = ({ error, loading, onRetry, fallback }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const isSessionOver = error === 401;

  useEffect(() => {
    if (!isSessionOver) return;
    logout();
    navigate('/login', { replace: true });
  }, [isSessionOver, logout, navigate]);

  if (isSessionOver) return null;

  return (
    <Alert
      tone={error === 404 ? 'info' : 'error'}
      action={error !== 403 && (
        <Button variant="secondary" className="px-4" onClick={onRetry} loading={loading}>{t('common.retry')}</Button>
      )}
    >
      {ERROR_KEYS[error] ? t(ERROR_KEYS[error]) : fallback || t('aiTraces.errors.serverError')}
    </Alert>
  );
};

export default LoadError;
