import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher({ className = "" }) {
  const { i18n } = useTranslation();

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className={`flex gap-0.5 ${className}`}>
      <button 
        type="button"
        lang="es"
        aria-label="Español"
        aria-pressed={i18n.language.startsWith('es')}
        onClick={() => changeLanguage('es')}
        className={`min-w-11 h-11 md:min-w-9 md:h-8 px-2 text-sm font-semibold rounded-lg transition-colors ${
          i18n.language.startsWith('es') 
            ? 'bg-neutral-light text-neutral-dark' 
            : 'text-muted hover:text-neutral-dark'
        }`}
      >
        ES
      </button>
      <button 
        type="button"
        lang="en"
        aria-label="English"
        aria-pressed={i18n.language.startsWith('en')}
        onClick={() => changeLanguage('en')}
        className={`min-w-11 h-11 md:min-w-9 md:h-8 px-2 text-sm font-semibold rounded-lg transition-colors ${
          i18n.language.startsWith('en') 
            ? 'bg-neutral-light text-neutral-dark' 
            : 'text-muted hover:text-neutral-dark'
        }`}
      >
        EN
      </button>
    </div>
  );
}
