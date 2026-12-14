import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PasswordToggle from '../common/PasswordToggle';
import { controlClass } from './controlClass';

/** Identificadores que unen la etiqueta, la ayuda y el error con su campo */
const useFieldIds = ({ id, hint, error }) => {
  const autoId = useId();
  const fieldId = id || autoId;
  const messageId = `${fieldId}-message`;
  return {
    fieldId,
    messageId,
    control: {
      id: fieldId,
      'aria-describedby': error || hint ? messageId : undefined,
      'aria-invalid': error ? true : undefined,
    },
  };
};

/**
 * Etiqueta arriba, control, y debajo la ayuda o el error (nunca los dos a la vez).
 * Lo usan todos los campos de este fichero; sirve suelto para un control propio.
 */
export const Field = ({ fieldId, messageId, label, optional, hint, error, counter, className = '', children }) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-semibold text-neutral-dark mb-1.5">
        {label}
        {optional && <span className="font-normal text-muted"> ({t('common.optional')})</span>}
      </label>
      {children}
      {(error || hint || counter) && (
        <div className="mt-1.5 flex justify-between gap-4 text-sm">
          <p id={messageId} className={error ? 'text-red-700 font-medium' : 'text-muted'}>
            {error || hint}
          </p>
          {counter && <span className="text-muted tabular-nums shrink-0">{counter}</span>}
        </div>
      )}
    </div>
  );
};

/** Campo de texto, número, fecha o correo. `prefix` y `suffix` son texto fijo, como «$» u «horas». */
export const TextInput = ({ label, optional, hint, error, id, prefix, suffix, className, inputClassName = '', ...props }) => {
  const { fieldId, messageId, control } = useFieldIds({ id, hint, error });

  return (
    <Field {...{ fieldId, messageId, label, optional, hint, error, className }}>
      <div className="relative">
        {prefix && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          type="text"
          {...control}
          className={controlClass(error, `${prefix ? 'pl-8' : ''} ${suffix ? 'pr-20' : ''} ${inputClassName}`)}
          {...props}
        />
        {suffix && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
    </Field>
  );
};

/** Texto largo. Con `maxLength` enseña cuántos caracteres van. */
export const TextArea = ({ label, optional, hint, error, id, className, rows = 4, value = '', maxLength, ...props }) => {
  const { fieldId, messageId, control } = useFieldIds({ id, hint, error });
  const counter = maxLength ? `${value.length}/${maxLength}` : undefined;

  return (
    <Field {...{ fieldId, messageId, label, optional, hint, error, counter, className }}>
      <textarea
        rows={rows}
        value={value}
        maxLength={maxLength}
        {...control}
        className={controlClass(error, 'block py-2.5 leading-relaxed resize-y')}
        {...props}
      />
    </Field>
  );
};

export const Select = ({ label, optional, hint, error, id, className, children, ...props }) => {
  const { fieldId, messageId, control } = useFieldIds({ id, hint, error });

  return (
    <Field {...{ fieldId, messageId, label, optional, hint, error, className }}>
      <div className="relative">
        <select {...control} className={controlClass(error, 'appearance-none pr-11')} {...props}>
          {children}
        </select>
        <ChevronDown
          size={18}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </Field>
  );
};

/** Contraseña con su botón de mostrar u ocultar. `children` va entre el campo y la ayuda. */
export const PasswordInput = ({ label, hint, error, id, className, children, disabled, ...props }) => {
  const [visible, setVisible] = useState(false);
  const { fieldId, messageId, control } = useFieldIds({ id, hint, error });

  return (
    <Field {...{ fieldId, messageId, label, hint, error, className }}>
      <div className="relative">
        <input
          {...control}
          type={visible ? 'text' : 'password'}
          disabled={disabled}
          className={controlClass(error, 'pr-13')}
          {...props}
        />
        <PasswordToggle visible={visible} onToggle={() => setVisible((v) => !v)} disabled={disabled} />
      </div>
      {children}
    </Field>
  );
};

/** Deslizador con su valor a la vista */
export const RangeInput = ({ label, valueLabel, min, max, minLabel, maxLabel, className, ...props }) => {
  const id = useId();

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-neutral-dark">{label}</label>
        <output htmlFor={id} className="text-sm font-semibold text-neutral-dark tabular-nums">{valueLabel}</output>
      </div>
      <input id={id} type="range" min={min} max={max} className="block w-full h-11 accent-primary cursor-pointer" {...props} />
      <div className="flex justify-between text-sm text-muted -mt-1.5" aria-hidden="true">
        <span>{minLabel ?? min}</span>
        <span>{maxLabel ?? max}</span>
      </div>
    </div>
  );
};

/** Casilla con su texto al lado; toda la línea se puede tocar */
export const Checkbox = ({ label, hint, ...props }) => {
  const id = useId();

  return (
    <div>
      <label className="flex items-center gap-3 min-h-11 cursor-pointer text-neutral-dark">
        <input
          type="checkbox"
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="w-5 h-5 shrink-0 accent-primary cursor-pointer"
          {...props}
        />
        {label}
      </label>
      {hint && <p id={`${id}-hint`} className="text-sm text-muted ml-8">{hint}</p>}
    </div>
  );
};
