import { Fragment } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../ui/Card';

/**
 * Lo que contesta un modelo con los textos de debajo. Detrás de cada frase va el número de los
 * que cita, que lleva hasta ellos. El backend solo manda una respuesta si cada frase cita algún
 * texto, sus cifras están en él y otro modelo, al revisarla, encuentra en él todo lo que dice.
 * @param {Object} answer - De useKnowledge: {status, sentences, review}. review es lo que dijo esa
 *   revisión: 'passed', 'failed' o nada si no la hubo
 * @param {Array} passages - Los textos, en el orden en que salen en la página
 */
const WrittenAnswer = ({ answer, passages }) => {
  const { t } = useTranslation();

  const citation = (key) => {
    const position = passages.findIndex((passage) => passage.key === key);
    return (
      <a
        key={key}
        href={`#source-${position + 1}`}
        aria-label={t('help.citation', { number: position + 1, title: passages[position].title })}
        className="px-0.5 text-sm font-semibold text-primary hover:underline underline-offset-4"
      >
        [{position + 1}]
      </a>
    );
  };

  return (
    <Card title={t('help.answerTitle')} titleAs="h3" className="mt-4">
      {/* Llega después que los textos: se anuncia sola, y con su hueco guardado los mueve poco */}
      <div aria-live="polite" className="min-h-24 max-w-prose">
        {answer.status === 'writing' && (
          <p className="flex items-center gap-2 text-muted">
            <Loader2 size={18} className="shrink-0 animate-spin text-primary" aria-hidden="true" />
            {t('help.writing')}
          </p>
        )}
        {answer.status === 'written' && (
          <>
            <p className="leading-relaxed text-neutral-dark break-words">
              {answer.sentences.map(({ text, passages: cited }, index) => (
                <Fragment key={index}>
                  <span lang="es">{text}</span> {cited.map(citation)}{' '}
                </Fragment>
              ))}
            </p>
            <p className="mt-3 text-sm text-muted">
              {t(answer.review === 'passed' ? 'help.reviewedAnswerNotice' : 'help.answerNotice')}
            </p>
          </>
        )}
        {answer.status === 'not_in_sources' && <p className="text-neutral-dark">{t('help.notInSources')}</p>}
        {answer.status === 'unavailable' && (
          <p className="text-muted">{t(answer.review === 'failed' ? 'help.reviewFailed' : 'help.writingUnavailable')}</p>
        )}
      </div>
    </Card>
  );
};

export default WrittenAnswer;
