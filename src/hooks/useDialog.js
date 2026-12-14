import { useEffect, useRef } from 'react';

/**
 * Abre un `<dialog>` al montarse: encierra el foco, bloquea el desplazamiento de
 * detrás y, al desmontarse, devuelve el foco a quien lo abrió.
 * @returns {React.RefObject<HTMLDialogElement>}
 */
export const useDialog = () => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;

    dialog.showModal();
    document.body.style.overflow = 'hidden';
    // Con ratón se empieza a escribir directamente. Con el dedo no: abriría el teclado encima.
    const firstField = window.matchMedia('(pointer: fine)').matches && dialog.querySelector('[data-autofocus]');
    (firstField || dialog.querySelector('h2')).focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      previousFocus?.focus?.();
    };
  }, []);

  return dialogRef;
};
