import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Wrench, Zap, BrickWall, PaintRoller, Hammer, ArrowRight } from 'lucide-react';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';

// Los cinco oficios que cubre la plataforma (OTHER no se anuncia).
const TRADES = [
  { code: 'PLUMBER', icon: Wrench },
  { code: 'ELECTRICIAN', icon: Zap },
  { code: 'MASON', icon: BrickWall },
  { code: 'PAINTER', icon: PaintRoller },
  { code: 'CARPENTER', icon: Hammer },
];

export default function Landing() {
  const { t } = useTranslation();
  const steps = [1, 2, 3].map((n) => ({
    n,
    title: t(`landing.step${n}Title`),
    desc: t(`landing.step${n}Desc`),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Header />

      <main className="flex-1">
        {/* Qué es y para quién */}
        <section className="bg-neutral-light">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
            <h1 className="font-heading text-3xl sm:text-5xl font-bold text-neutral-dark leading-tight max-w-3xl">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-dark/80 max-w-2xl leading-relaxed">
              {t('landing.heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                to="/register?role=CLIENT"
                className="inline-flex items-center justify-center min-h-11 bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-3 rounded-lg transition-colors"
              >
                {t('landing.ctaClient')}
              </Link>
              <Link
                to="/register?role=WORKER"
                className="inline-flex items-center justify-center min-h-11 bg-surface hover:border-neutral-dark/40 text-neutral-dark font-semibold px-6 py-3 rounded-lg border border-neutral-dark/20 transition-colors"
              >
                {t('landing.ctaWorker')}
              </Link>
            </div>

            <ul
              className="mt-10 pt-6 border-t border-neutral-dark/10 flex flex-wrap gap-x-6 gap-y-3"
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
        </section>

        {/* Cómo funciona */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-dark">
              {t('landing.howItWorksTitle')}
            </h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-3">
              {steps.map(({ n, title, desc }) => (
                <li key={n} className="border-t-2 border-neutral-dark pt-4">
                  <span className="text-sm font-semibold text-primary">{t('landing.stepLabel', { n })}</span>
                  <h3 className="mt-1 font-heading text-lg font-bold text-neutral-dark">{title}</h3>
                  <p className="mt-2 text-sm text-neutral-dark/75 leading-relaxed">{desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Demo */}
        <section className="pb-12 sm:pb-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="rounded-xl border border-neutral-dark/15 p-6 sm:p-8 sm:flex sm:items-center sm:justify-between sm:gap-8">
              <div className="max-w-xl">
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-neutral-dark">
                  {t('landing.demoTitle')}
                </h2>
                <p className="mt-2 text-neutral-dark/75 leading-relaxed">{t('landing.demoText')}</p>
                <p className="mt-3 text-sm text-neutral-dark/60">{t('landing.portfolioNote')}</p>
              </div>
              <Link
                to="/login"
                className="mt-6 sm:mt-0 inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11 shrink-0 bg-neutral-dark hover:bg-neutral-dark/90 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
              >
                {t('landing.demoCta')}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
