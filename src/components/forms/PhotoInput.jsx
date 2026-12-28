import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';

/**
 * Foto de un formulario. Se elige tocando la zona o arrastrando el archivo a ella.
 * @param {Object} photo - Lo que devuelve usePhotoFile()
 * @param {string} [currentUrl] - Foto ya guardada, al editar
 */
const PhotoInput = ({ name, label, optional, hint, error, photo, currentUrl, disabled }) => {
  const { t } = useTranslation();
  const id = useId();
  const inputRef = useRef(null);
  const messageRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const shown = photo.preview || currentUrl;
  const message = photo.error || error || hint || t('photo.hint');
  const isError = Boolean(photo.error || error);

  // El aviso va debajo de la foto: en un teléfono pequeño lo taparían los botones de la ventana
  useEffect(() => {
    if (isError) messageRef.current.scrollIntoView({ block: 'nearest' });
  }, [isError, message]);

  const handleChange = (event) => {
    photo.select(event.target.files?.[0]);
    event.target.value = ''; // permite volver a elegir el mismo archivo
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) photo.select(event.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-dark mb-1.5">
        {label}
        {optional && <span className="font-normal text-muted"> ({t('common.optional')})</span>}
      </label>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={disabled}
        aria-describedby={`${id}-message`}
        aria-invalid={isError || undefined}
        className="sr-only peer"
      />
      {shown ? (
        <div className="flex items-center gap-4">
          <img src={shown} alt={t('photo.preview')} className="w-24 h-24 rounded-lg object-cover border border-line shrink-0" />
          <div className="min-w-0 flex-1">
            {photo.file && <p className="text-sm text-neutral-dark truncate mb-2">{photo.file.name}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" className="px-4" onClick={() => inputRef.current?.click()} disabled={disabled}>
                {t('photo.change')}
              </Button>
              {photo.file && (
                <Button variant="quiet" className="px-3" onClick={photo.clear} disabled={disabled}>
                  {t('photo.remove')}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex items-center gap-3 min-h-16 px-4 rounded-lg border border-dashed cursor-pointer transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${
            isError ? 'border-red-700' : 'border-line-strong hover:border-neutral-dark'
          } ${dragging ? 'bg-primary/5 border-primary' : ''}`}
        >
          <ImagePlus size={22} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="text-neutral-dark">
            <span className="font-semibold">{t('photo.choose')}</span>
            <span className="hidden sm:inline text-muted"> {t('photo.orDrop')}</span>
          </span>
        </label>
      )}
      <p
        ref={messageRef}
        id={`${id}-message`}
        className={`mt-1.5 text-sm scroll-my-5 ${isError ? 'text-red-700 font-medium' : 'text-muted'}`}
      >
        {message}
      </p>
    </div>
  );
};

export default PhotoInput;
