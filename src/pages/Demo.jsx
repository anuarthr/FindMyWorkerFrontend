import { useTranslation } from 'react-i18next';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import DemoAccounts from '../components/demo/DemoAccounts';
import Alert from '../components/ui/Alert';
import { DEMO_PASSWORD } from '../config/demoAccounts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLogin } from '../hooks/useLogin';

/** Entrada sin registro: se elige una cuenta de ejemplo y ya se está dentro */
const Demo = () => {
  const { t } = useTranslation();
  const { enter, pending, error } = useLogin();
  useDocumentTitle(t('demo.title'));

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Header />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-10 sm:py-16">
        <h1 className="text-2xl sm:text-4xl font-bold text-neutral-dark">{t('demo.title')}</h1>
        <p className="mt-3 text-muted leading-relaxed">{t('demo.subtitle')}</p>
        {error && <Alert className="mt-6">{error}</Alert>}
        <DemoAccounts
          className="mt-6 bg-surface rounded-xl border border-line px-4 sm:px-6"
          onEnter={(email) => enter(email, DEMO_PASSWORD, email)}
          pending={pending}
          disabled={pending !== null}
          detail={({ key }) => <span className="block text-sm text-muted">{t(`demo.try_${key}`)}</span>}
        />
        <p className="mt-4 text-sm text-muted">{t('demo.shared')}</p>
      </main>
      <Footer />
    </div>
  );
};

export default Demo;
