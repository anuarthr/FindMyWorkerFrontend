import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Menú o panel que cuelga de un botón: se cierra al pulsar fuera y con Escape,
 * que además devuelve el foco al botón.
 * @returns {{isOpen: boolean, toggle: Function, close: Function, containerRef: Object, buttonRef: Object}}
 */
export const useDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((open) => !open), []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  return { isOpen, toggle, close, containerRef, buttonRef };
};
