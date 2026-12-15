import { useTranslation } from 'react-i18next';
import { PasswordInput } from '../ui/Field';
import { getPasswordStrength } from '../../utils/passwordStrength';

const LEVELS = {
  1: { key: 'changePassword.weak', bar: 'bg-red-700', text: 'text-red-700' },
  2: { key: 'changePassword.medium', bar: 'bg-amber-600', text: 'text-amber-800' },
  3: { key: 'changePassword.strong', bar: 'bg-green-700', text: 'text-green-800' },
};

const StrengthMeter = ({ password }) => {
  const { t } = useTranslation();
  const level = getPasswordStrength(password);
  if (!level) return null;
  const { key, bar, text } = LEVELS[level];

  return (
    <div className="mt-2 flex items-center gap-3">
      <div className="flex gap-1 flex-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span key={step} className={`h-1 flex-1 rounded-full ${step <= level ? bar : 'bg-line'}`} />
        ))}
      </div>
      <p className={`text-sm font-medium ${text}`} aria-live="polite">{t(key)}</p>
    </div>
  );
};

/** Contraseña nueva y su repetición. La usan el cambio y la recuperación de contraseña. */
const NewPasswordFields = ({ values, errors, onChange, disabled }) => {
  const { t } = useTranslation();

  return (
    <>
      <PasswordInput
        name="new_password"
        label={t('changePassword.newPassword')}
        hint={t('changePassword.requirements')}
        error={errors.new_password}
        value={values.new_password}
        onChange={onChange}
        autoComplete="new-password"
        disabled={disabled}
      >
        <StrengthMeter password={values.new_password} />
      </PasswordInput>
      <PasswordInput
        name="confirm_password"
        label={t('changePassword.confirmPassword')}
        error={errors.confirm_password}
        value={values.confirm_password}
        onChange={onChange}
        autoComplete="new-password"
        disabled={disabled}
      />
    </>
  );
};

export default NewPasswordFields;
