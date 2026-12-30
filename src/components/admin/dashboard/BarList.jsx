import { useTranslation } from 'react-i18next';
import { formatNumber } from '../../../utils/dashboardHelpers';

/**
 * Cantidades por categoría: una barra por fila y la cifra al lado, así que no
 * hace falta ni eje ni leyenda.
 * @param {{key: string, label: string, value: number}[]} items
 * @param {number} [total] - Si llega, junto a la cifra sale el porcentaje y la barra llena es el total;
 *   si no, la barra llena es la cantidad más alta
 */
const BarList = ({ items, total }) => {
  const { i18n } = useTranslation();
  const max = total > 0 ? total : Math.max(...items.map((item) => item.value), 1);
  // «66,7 %» en español y «66.7%» en inglés
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 1 });

  return (
    <ul className="space-y-4">
      {items.map(({ key, label, value }) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-neutral-dark">{label}</span>
            <span className="tabular-nums text-neutral-dark font-semibold">
              {formatNumber(value)}
              {total > 0 && (
                <span className="inline-block w-16 text-right text-sm font-normal text-muted">
                  {percent.format(value / total)}
                </span>
              )}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-r bg-neutral-light" aria-hidden="true">
            <div className="h-full rounded-r bg-primary" style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

export default BarList;
