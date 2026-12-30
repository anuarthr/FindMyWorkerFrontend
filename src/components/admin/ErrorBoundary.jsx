import { Component } from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

const Fallback = ({ onRetry }) => {
  const { t } = useTranslation();

  return (
    <Alert action={<Button variant="secondary" className="px-4" onClick={onRetry}>{t('common.retry')}</Button>}>
      {t('adminDashboard.errors.serverError')}
    </Alert>
  );
};

/**
 * Si lo de dentro falla al pintarse, deja un aviso en su sitio y el resto de la página sigue
 * @param {React.ReactNode} [fallback] - Otro aviso; por defecto, el de un gráfico, con «Reintentar»
 * @param {string} [resetKey] - Al cambiar se vuelve a intentar: la ruta, si lo de dentro son páginas
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info);
    }
    // En producción, conectar aquí un registro externo de errores
  }

  componentDidUpdate(previous) {
    if (this.state.hasError && previous.resetKey !== this.props.resetKey) this.setState({ hasError: false });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return this.props.fallback ?? <Fallback onRetry={() => this.setState({ hasError: false })} />;
  }
}

export default ErrorBoundary;
