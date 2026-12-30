import { useEffect } from 'react';

const APP = 'FindMyWorker';

/**
 * Título de la pestaña: el de la pantalla y el de la aplicación.
 * @param {string} [title] - Sin él, o mientras no se sabe, solo el de la aplicación
 */
export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · ${APP}` : APP;
    return () => {
      document.title = APP;
    };
  }, [title]);
};
