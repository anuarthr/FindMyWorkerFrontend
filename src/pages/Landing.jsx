import { useTranslation } from 'react-i18next';
import { Wrench, Zap, BrickWall, PaintRoller, Hammer } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import AssistantExample from '../components/landing/AssistantExample';
import HowItWorks from '../components/landing/HowItWorks';
import MeasuredFeatures from '../components/landing/MeasuredFeatures';
import { MEASURED_ON } from '../components/landing/measurements';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonClass';
import { REPOSITORIES } from '../config/constants';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getDateLocale } from '../utils/orderHelpers';

// Los cinco oficios que cubre la plataforma (OTHER no se anuncia).
const TRADES = [
  { code: 'PLUMBER', icon: Wrench },
  { code: 'ELECTRICIAN', icon: Zap },
  { code: 'MASON', icon: BrickWall },
  { code: 'PAINTER', icon: PaintRoller },
  { code: 'CARPENTER', icon: Hammer },
];

const BEHIND = ['gateway', 'memory', 'traces', 'filters', 'mcp', 'evals'];

const HEADING = 'text-2xl sm:text-3xl font-bold text-neutral-dark';

export default function Landing() {
  const { t, i18n } = useTranslation();
  useDocumentTitle(t('landing.pageTitle'));
  // Mediodía, para que ninguna zona horaria la cambie de día
  const measuredOn = new Date(`${MEASURED_ON}T12:00:00`).toLocaleDateString(getDateLocale(i18n.language), { dateStyle: 'long' });

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Header />

      <main className="flex-1">
        {/* Qué es, para quién y cómo contesta */}
        <section className="bg-page border-b border-line">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center">
            <div>
              <h1 className="text-3xl sm:text-5xl font-bold text-neutral-dark leading-tight">
                {t('landing.heroTitle')}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-neutral-dark max-w-2xl leading-relaxed">
                {t('landing.heroSubtitle')}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button to="/demo" className="px-6 py-3">{t('landing.demoCta')}</Button>
                <Button to="/register" variant="secondary" className="px-6 py-3">{t('header.register')}</Button>
              </div>
              <p className="mt-3 text-sm text-muted">{t('landing.demoNote')} {t('landing.portfolioNote')}</p>

              <ul
                className="mt-10 pt-6 border-t border-line flex flex-wrap gap-x-6 gap-y-3"
                aria-label={t('landing.tradesLabel')}
              >
                {TRADES.map(({ code, icon }) => {
                  const Icon = icon;
                  return (
                    <li key={code} className="flex items-center gap-2 text-sm font-medium text-neutral-dark">
                      <Icon size={18} className="text-primary" aria-hidden="true" />
                      {t(`professions.${code}`)}
                    </li>
                  );
                })}
              </ul>
            </div>
            <AssistantExample />
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
            <h2 className={HEADING}>{t('landing.howItWorksTitle')}</h2>
            <HowItWorks />
            <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-1">
              <Button to="/register?role=CLIENT" variant="quiet" className="px-0">{t('landing.ctaClient')}</Button>
              <Button to="/register?role=WORKER" variant="quiet" className="px-0">{t('landing.ctaWorker')}</Button>
            </p>
          </div>
        </section>

        {/* La IA: qué hace, lo medido y lo que hay detrás */}
        <section id="ai" className="scroll-mt-16 bg-page border-y border-line">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
            <h2 className={HEADING}>{t('landing.ai.title')}</h2>
            <p className="mt-3 max-w-3xl text-neutral-dark leading-relaxed">{t('landing.ai.intro')}</p>
            <div className="mt-8">
              <MeasuredFeatures />
            </div>
            <p className="mt-3 text-sm text-muted">{t('landing.ai.measuredOn', { date: measuredOn })}</p>

            <h3 className="mt-12 text-xl font-bold text-neutral-dark">{t('landing.behind.title')}</h3>
            <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {BEHIND.map((key) => (
                <div key={key}>
                  <dt className="font-semibold text-neutral-dark">{t(`landing.behind.${key}.name`)}</dt>
                  <dd className="mt-1 text-sm text-muted leading-relaxed">{t(`landing.behind.${key}.what`)}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-10 text-neutral-dark">{t('landing.behind.stack')}</p>
            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              {['backend', 'web'].map((name) => (
                <a key={name} href={REPOSITORIES[name]} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
                  <FaGithub size={18} aria-hidden="true" />
                  {t(`landing.behind.code_${name}`)}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Demo */}
        <section>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 sm:flex sm:items-center sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <h2 className={HEADING}>{t('landing.demoTitle')}</h2>
              <p className="mt-3 text-muted leading-relaxed">{t('landing.demoText')}</p>
            </div>
            <Button to="/demo" className="mt-6 sm:mt-0 w-full sm:w-auto shrink-0 px-6 py-3">{t('landing.demoCta')}</Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
