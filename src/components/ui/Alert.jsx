import { AlertCircle, AlertTriangle, CheckCircle, Info } from 'lucide-react';

const TONES = {
  error: { icon: AlertCircle, box: 'bg-red-50 border-red-200 text-red-900', mark: 'text-red-700' },
  success: { icon: CheckCircle, box: 'bg-green-50 border-green-200 text-green-900', mark: 'text-green-700' },
  warning: { icon: AlertTriangle, box: 'bg-amber-50 border-amber-200 text-amber-900', mark: 'text-amber-700' },
  info: { icon: Info, box: 'bg-neutral-light/50 border-line text-neutral-dark', mark: 'text-muted' },
};

/** Aviso dentro de la página. Los errores se anuncian al momento; el resto, cuando el lector acaba. */
const Alert = ({ tone = 'error', title, action, className = '', children }) => {
  const { icon: Icon, box, mark } = TONES[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-4 py-3 text-sm flex items-start gap-3 ${box} ${className}`}
    >
      <Icon size={18} className={`shrink-0 mt-0.5 ${mark}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="whitespace-pre-line break-words">{children}</div>}
      </div>
      {action}
    </div>
  );
};

export default Alert;
