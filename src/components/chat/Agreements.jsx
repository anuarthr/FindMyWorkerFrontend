import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, CircleCheck, CircleDashed, CircleQuestionMark, Hourglass, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { topicText, valueText } from '../../utils/agreementTexts';
import { getDateLocale } from '../../utils/orderHelpers';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

const GROUPS = {
  agreed: { icon: CircleCheck, mark: 'text-green-700' },
  proposed: { icon: Hourglass, mark: 'text-amber-700' },
  unclear: { icon: CircleQuestionMark, mark: 'text-muted' },
  pending: { icon: CircleDashed, mark: 'text-muted' },
};

const Group = ({ name, children }) => {
  const { t } = useTranslation();
  const id = useId();
  const { icon: Icon, mark } = GROUPS[name];

  return (
    <section aria-labelledby={id} className="mt-5">
      <h4 id={id} className="flex items-center gap-2 font-bold text-neutral-dark">
        <Icon size={18} className={`shrink-0 ${mark}`} aria-hidden="true" />
        {t(`agreements.${name}`)}
      </h4>
      {children}
    </section>
  );
};

/** Un tema del chat. Al pulsarlo lleva a sus mensajes; sin ellos solo se lee. */
const Topic = ({ item, dashed, onShow }) => {
  const { t, i18n } = useTranslation();
  const [opening, setOpening] = useState(false);
  const { topic, value, status, proposed_by: side, messages } = item;
  const box = `w-full rounded-lg border border-line-strong px-3 py-2 text-left ${dashed ? 'border-dashed' : ''}`;
  const Icon = opening ? Loader2 : ChevronRight;

  const text = (
    <>
      <span className="block text-sm text-muted">{topicText(topic, t)}</span>
      {value && (
        <span className="block font-semibold text-neutral-dark first-letter:uppercase">{valueText(item, t, i18n.language)}</span>
      )}
      {status === 'proposed' && <span className="block text-sm text-neutral-dark">{t(`agreements.proposedBy.${side}`)}</span>}
    </>
  );

  if (!messages.length) {
    return (
      <div className={box}>
        {text}
        <span className="block text-sm text-neutral-dark">{t('agreements.noMessages')}</span>
      </div>
    );
  }

  const show = async (event) => {
    setOpening(true);
    await onShow(item, event.currentTarget);
    setOpening(false);
  };

  return (
    <button
      type="button"
      onClick={show}
      aria-busy={opening || undefined}
      className={`${box} flex items-center gap-2 transition-colors hover:border-neutral-dark hover:bg-neutral-light/40`}
    >
      <span className="min-w-0 flex-1">
        {text}
        <span className="block text-sm font-semibold text-primary">{t('agreements.seeMessages', { count: messages.length })}</span>
      </span>
      <Icon size={18} className={`shrink-0 text-primary ${opening ? 'animate-spin' : ''}`} aria-hidden="true" />
    </button>
  );
};

/** Lo que se leyó: primero lo acordado, después lo que alguien propuso, lo que no quedó claro y lo que falta */
const Reading = ({ result, outdated, onReadAgain, onShow }) => {
  const { t, i18n } = useTranslation();
  const { items, unclear, pending, source, notice, messages_read: read, messages_total: total } = result;
  const groups = {
    agreed: items.filter(({ status }) => status === 'agreed'),
    proposed: items.filter(({ status }) => status === 'proposed'),
    unclear,
  };
  const left = new Intl.ListFormat(getDateLocale(i18n.language)).format(
    pending.map((topic) => topicText(topic, t).toLowerCase()),
  );

  return (
    <>
      <p className="mt-1 text-sm text-muted">{t(`agreements.notice.${source}`, { notice, defaultValue: notice })}</p>
      {read < total && <p className="mt-2 text-sm font-semibold text-neutral-dark">{t('agreements.partial', { read, total })}</p>}
      {outdated && (
        <Alert tone="info" className="mt-3">
          <p>{t('agreements.outdated')}</p>
          <Button variant="quiet" className="-ml-3 px-3" onClick={onReadAgain}>{t('agreements.readAgain')}</Button>
        </Alert>
      )}

      {Object.entries(groups).filter(([, topics]) => topics.length).map(([name, topics]) => (
        <Group key={name} name={name}>
          {name === 'unclear' && <p className="mt-1 text-sm text-muted">{t('agreements.unclearHint')}</p>}
          <ul className="mt-2 space-y-2">
            {topics.map((item, index) => (
              <li key={index}><Topic item={item} dashed={name === 'proposed'} onShow={onShow} /></li>
            ))}
          </ul>
        </Group>
      ))}
      {pending.length > 0 && (
        <Group name="pending">
          <p className="mt-1 text-neutral-dark first-letter:uppercase">{left}</p>
        </Group>
      )}
    </>
  );
};

/**
 * «¿Qué acordamos?» (IA-05), encima de la conversación. Sin abrir sigue montado: al volver de un
 * mensaje, la lectura está donde se dejó y el foco, en el dato que se pulsó.
 * @param {boolean} isOpen
 * @param {Object} agreements - De useAgreements
 * @param {Function} onShow - onShow(item): enseña los mensajes de un dato. Espera si hay que cargarlos
 */
const Agreements = ({ isOpen, agreements, onShow }) => {
  const { t } = useTranslation();
  const { status, reader, result, outdated, error, start, accept } = agreements;
  const titleRef = useRef(null);
  const pressedRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    (pressedRef.current ?? titleRef.current).focus();
    pressedRef.current = null;
  }, [isOpen]);

  // El botón que se pulsa desaparece mientras se lee: sin esto, el foco se perdería con él
  const fromTitle = (action) => () => {
    titleRef.current.focus();
    action();
  };

  const show = (item, button) => {
    pressedRef.current = button;
    return onShow(item);
  };

  const waiting = status === 'checking' ? t('common.loading') : status === 'reading' && t(`agreements.reading.${reader}`);

  return (
    <div className={`absolute inset-0 overflow-y-auto overscroll-contain bg-surface p-4 ${isOpen ? '' : 'invisible'}`}>
      <h3 ref={titleRef} tabIndex={-1} className="text-lg font-bold text-neutral-dark outline-none">{t('agreements.title')}</h3>

      {/* Siempre está, para que el lector de pantalla anuncie lo que cambia dentro */}
      <div role="status">
        {waiting && (
          <p className="mt-4 flex items-center gap-3 text-muted">
            <Loader2 size={22} className="shrink-0 animate-spin text-primary" aria-hidden="true" />
            {waiting}
          </p>
        )}
        {status === 'warning' && <p className="mt-2 text-neutral-dark">{t('agreements.warning')}</p>}
        {status === 'done' && (result.anything_agreed ? (
          <p className="sr-only">{t('agreements.ready')}</p>
        ) : (
          <p className="mt-1 font-semibold text-neutral-dark">
            {t('agreements.nothing', { message: result.message, context: result.items.length ? 'proposals' : undefined })}
          </p>
        ))}
      </div>

      {status === 'warning' && <Button className="mt-4 w-full" onClick={fromTitle(accept)}>{t('agreements.read')}</Button>}
      {status === 'failed' && (
        <>
          <Alert className="mt-3">{t(`agreements.errors.${error.code}`, { count: error.minutes })}</Alert>
          {error.code !== 'forbidden' && (
            <Button variant="secondary" className="mt-3 w-full" onClick={fromTitle(start)}>{t('common.retry')}</Button>
          )}
        </>
      )}
      {status === 'done' && <Reading result={result} outdated={outdated} onReadAgain={fromTitle(start)} onShow={show} />}
    </div>
  );
};

export default Agreements;
