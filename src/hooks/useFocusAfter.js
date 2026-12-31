import { useEffect } from 'react';

/**
 * Un botón que se desactiva mientras guarda pierde el foco, y si después desaparece no hay a dónde
 * devolverlo. Al acabar lo lleva a `ref`, salvo que la persona ya esté en otro sitio.
 * @param {boolean} busy - Se está guardando
 * @param {React.RefObject<HTMLElement>} ref - Elemento que puede recibir el foco
 */
export const useFocusAfter = (busy, ref) => {
  useEffect(() => {
    if (!busy) return undefined;
    const target = ref.current;
    return () => {
      if (document.activeElement === document.body) target.focus({ preventScroll: true });
    };
  }, [busy, ref]);
};
