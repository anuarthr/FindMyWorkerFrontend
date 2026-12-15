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

/** Si un gráfico falla al pintarse, deja un aviso en su sitio y el resto de la página sigue */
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

  render() {
    if (this.state.hasError) return <Fallback onRetry={() => this.setState({ hasError: false })} />;
    return this.props.children;
  }
}

export default ErrorBoundary;
