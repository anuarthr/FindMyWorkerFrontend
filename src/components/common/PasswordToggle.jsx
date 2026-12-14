import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Botón de mostrar u ocultar dentro de un campo de contraseña (el contenedor va en `relative`) */
const PasswordToggle = ({ visible, onToggle, disabled = false }) => {
  const { t } = useTranslation();
  const Icon = visible ? EyeOff : Eye;

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
      className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-neutral-dark/50 hover:text-neutral-dark transition-colors disabled:opacity-50 cursor-pointer"
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
};

export default PasswordToggle;
