import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { getAvatarUrl } from '../../utils/profileHelpers';

/**
 * Foto de perfil. No se sube hasta guardar el formulario.
 * @param {Object} photo - Lo que devuelve usePhotoFile()
 */
const AvatarInput = ({ user, photo, disabled }) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);

  const handleChange = (event) => {
    photo.select(event.target.files?.[0]);
    event.target.value = '';
  };

  return (
    <div role="group" aria-label={t('userProfile.avatarLabel')} className="flex items-center gap-4">
      <img
        src={photo.preview || getAvatarUrl(user)}
        alt=""
        className="w-20 h-20 rounded-full object-cover border border-line shrink-0"
      />
      <div className="min-w-0">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          aria-label={t('userProfile.avatarLabel')}
          tabIndex={-1}
          className="sr-only"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="px-4" onClick={() => inputRef.current?.click()} disabled={disabled}>
            {photo.file ? t('userProfile.avatarChange') : t('userProfile.avatarUpload')}
          </Button>
          {photo.file && (
            <Button variant="quiet" className="px-3" onClick={photo.clear} disabled={disabled}>
              {t('photo.remove')}
            </Button>
          )}
        </div>
        <p className={`mt-1.5 text-sm ${photo.error ? 'text-red-700 font-medium' : 'text-muted'}`} role={photo.error ? 'alert' : undefined}>
          {photo.error || t('photo.hint')}
        </p>
      </div>
    </div>
  );
};

export default AvatarInput;
