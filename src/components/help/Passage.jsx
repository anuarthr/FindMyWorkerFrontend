import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDay } from '../../utils/orderHelpers';

/**
 * Un texto más largo que esto empieza recogido a cinco líneas. Con el ancho máximo caben unos
 * 80 caracteres por línea, así que por debajo podría verse entero y «Leer completo» no haría nada.
 */
const LONG_TEXT = 400;

const ACTION = 'inline-flex items-center gap-1.5 min-h-11 font-semibold text-primary hover:underline underline-offset-4';

/**
 * Un texto de las fuentes, tal cual, con el enlace para comprobarlo. Va marcado como
 * español también con la interfaz en inglés, para que el lector de pantalla lo pronuncie bien.
 * @param {Object} passage - Texto de POST /api/knowledge/
 * @param {number} number - Con el que lo cita la respuesta redactada
 * @param {boolean} unfolded - Se enseña entero, por largo que sea
 */
const Passage = ({ passage, number, unfolded }) => {
  const { t, i18n } = useTranslation();
  const folds = !unfolded && passage.text.length > LONG_TEXT;
  const [open, setOpen] = useState(false);

  return (
    <li id={`source-${number}`} tabIndex={-1} className="scroll-mt-16 py-5 sm:py-6">
      <p className="text-sm text-muted">[{number}] {t(`help.kind_${passage.kind}`)}</p>
      <h3 lang="es" className="font-bold text-neutral-dark break-words">{passage.title}</h3>
      {passage.section && <p lang="es" className="font-semibold text-neutral-dark break-words">{passage.section}</p>}
      <p
        lang="es"
        className={`mt-2 max-w-prose whitespace-pre-line break-words leading-relaxed text-neutral-dark ${folds && !open ? 'line-clamp-5' : ''}`}
      >
        {passage.text}
      </p>
      <p className="flex flex-wrap items-center gap-x-5 text-sm text-muted">
        {folds && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={ACTION}>
            {open ? t('help.readLess') : t('help.readMore')}
          </button>
        )}
        <a href={passage.url} target="_blank" rel="noopener noreferrer" className={ACTION}>
          {t('help.openSource')}
          <span className="sr-only">: <span lang="es">{passage.title}</span> ({t('help.newTab')})</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
        {t('help.readOn', { date: formatDay(passage.read_on, i18n.language) })}
      </p>
    </li>
  );
};

export default Passage;
