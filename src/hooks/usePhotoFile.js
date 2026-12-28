import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Una foto elegida en un formulario, con su vista previa y las comprobaciones que
 * también hace el backend (JPG, PNG o WEBP, hasta 5 MB). No sube nada.
 * @param {Function} [onChange] - Al elegir otra foto o quitarla, para borrar el aviso de la anterior
 * @returns {{file: File|null, preview: string|null, error: string, select: Function, clear: Function}}
 */
export const usePhotoFile = (onChange) => {
  const { t } = useTranslation();
  const [photo, setPhoto] = useState({ file: null, preview: null });
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (photo.preview) URL.revokeObjectURL(photo.preview);
  }, [photo.preview]);

  const select = useCallback((file) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t('photo.typeError'));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t('photo.sizeError'));
      return;
    }
    setError('');
    setPhoto({ file, preview: URL.createObjectURL(file) });
    onChange?.();
  }, [t, onChange]);

  const clear = useCallback(() => {
    setError('');
    setPhoto({ file: null, preview: null });
    onChange?.();
  }, [onChange]);

  return { ...photo, error, select, clear };
};
