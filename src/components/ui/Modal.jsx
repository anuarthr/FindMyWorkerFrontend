import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../hooks/useDialog';

const WIDTHS = { sm: 'sm:max-w-md', md: 'sm:max-w-xl' };

/**
 * Ventana de la aplicación sobre `<dialog>`: el navegador encierra el foco, cierra
 * con Escape y bloquea lo de detrás. La cabecera y el pie quedan fijos y solo se
 * desplaza el contenido, así los botones están siempre a la vista.
 *
 * Se monta solo mientras está abierta. Con `onSubmit`, todo va dentro de un formulario.
 *
 * @param {boolean} [busy] - Mientras se guarda no se puede cerrar
 * @param {React.ReactNode} [footer] - Botones; el principal, el último
 */
const Modal = ({ title, description, onClose, busy = false, size = 'md', footer, onSubmit, formRef, children }) => {
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useDialog();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const Body = onSubmit ? 'form' : 'div';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // `cancel` también llega desde el selector de archivos de dentro: ese no cierra la ventana
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!busy) onCloseRef.current();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCloseRef.current();
      }}
      className={`m-0 mt-auto sm:m-auto w-full max-w-full ${WIDTHS[size]} max-h-[calc(100dvh-2rem)] p-0 bg-surface text-neutral-dark rounded-t-2xl sm:rounded-xl shadow-2xl overflow-hidden`}
    >
      <Body
        {...(onSubmit ? { onSubmit, noValidate: true, ref: formRef } : {})}
        className="flex flex-col max-h-[calc(100dvh-2rem)]"
      >
        <div className="shrink-0 flex items-start justify-between gap-3 pl-4 sm:pl-6 pr-2 sm:pr-3 pt-3 pb-2">
          <div className="min-w-0 pt-2">
            <h2 id={titleId} tabIndex={-1} className="text-xl font-bold leading-snug break-words focus:outline-none">
              {title}
            </h2>
            {description && <p className="text-sm text-muted mt-1">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t('common.close')}
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-muted hover:text-neutral-dark hover:bg-neutral-light/60 transition-colors disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 pt-2 pb-5 space-y-5">{children}</div>

        {/* En el teléfono los botones llenan el pie y cada uno parte de su texto, así el
            principal, que suele ser más largo, no se parte en dos líneas */}
        {footer && (
          <div className="shrink-0 border-t border-line px-4 sm:px-6 py-3 flex justify-end gap-3 *:flex-auto sm:*:flex-none">
            {footer}
          </div>
        )}
      </Body>
    </dialog>
  );
};

export default Modal;
