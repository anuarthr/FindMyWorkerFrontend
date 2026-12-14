import { useCallback, useRef, useState } from 'react';

/**
 * Errores por campo de un formulario. Al enseñarlos lleva el foco al primero,
 * para que en el teléfono no quede fuera de la vista.
 *
 * Las claves de `errors` son los `name` de los campos. El formulario lleva
 * `ref={formRef}` y `noValidate`: los avisos son los de la aplicación, en el
 * idioma elegido, y no los globos del navegador.
 */
export const useFormErrors = () => {
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  /** Guarda los errores y devuelve si hay alguno */
  const showErrors = useCallback((next) => {
    const found = Object.fromEntries(Object.entries(next).filter(([, message]) => message));
    setErrors(found);
    const [first] = Object.keys(found);
    if (!first) return false;
    const field = formRef.current?.elements?.namedItem(first);
    (field instanceof RadioNodeList ? field[0] : field)?.focus();
    return true;
  }, []);

  const clearError = useCallback((name) => {
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }, []);

  return { errors, showErrors, clearError, formRef };
};
