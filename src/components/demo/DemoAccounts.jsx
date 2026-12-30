import { ArrowRight, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEMO_ACCOUNTS } from '../../config/demoAccounts';
import ServerWait from '../common/ServerWait';

/**
 * Cuentas de ejemplo: cada fila entra directamente con esa cuenta.
 * @param {Function} onEnter - onEnter(correo)
 * @param {string|null} pending - Cuenta con la que se está entrando
 * @param {boolean} disabled - Ya se está entrando, con esta u otra
 * @param {Function} detail - detail(cuenta): segunda línea de la fila
 * @param {Function} [extra] - extra(cuenta): otra acción, a la derecha
 */
const DemoAccounts = ({ onEnter, pending, disabled, detail, extra, className = '' }) => {
  const { t } = useTranslation();
  const hover = disabled ? '' : 'group-hover:text-primary';

  return (
    <ul className={`divide-y divide-line ${className}`}>
      {DEMO_ACCOUNTS.map((account) => {
        const { key, email } = account;
        const entering = pending === email;
        return (
          <li key={key}>
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => !disabled && onEnter(email)}
                // Con `disabled` de verdad, quien va con el teclado perdería el foco durante la espera
                aria-disabled={disabled || undefined}
                aria-busy={entering || undefined}
                className="group flex-1 min-w-0 min-h-14 py-2.5 flex items-center gap-3 text-left aria-disabled:cursor-not-allowed"
              >
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold text-neutral-dark transition-colors ${hover}`}>
                    {t(`auth.demoRole_${key}`)}
                  </span>
                  {detail(account)}
                </span>
                {entering
                  ? <Loader2 size={18} className="shrink-0 animate-spin text-primary" aria-hidden="true" />
                  : <ArrowRight size={18} className={`shrink-0 text-muted transition-colors ${hover}`} aria-hidden="true" />}
              </button>
              {extra?.(account)}
            </div>
            {entering && <ServerWait className="mb-3">{t('serverWait.thenEnter')}</ServerWait>}
          </li>
        );
      })}
    </ul>
  );
};

export default DemoAccounts;
