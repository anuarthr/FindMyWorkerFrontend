import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { buttonClass } from './buttonClass';

/**
 * Botón de la aplicación. Con `to` se comporta como enlace.
 *
 * Un botón de enviar no se desactiva porque falten datos: se deja pulsar y el
 * formulario explica junto a cada campo lo que falta. `loading` sí lo bloquea.
 */
const Button = ({ variant = 'primary', loading = false, icon, to, className = '', children, type = 'button', disabled, ...props }) => {
  const Icon = loading ? Loader2 : icon;
  const content = (
    <>
      {Icon && <Icon size={18} className={`shrink-0 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={buttonClass(variant, className)} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, className)}
      {...props}
    >
      {content}
    </button>
  );
};

export default Button;
