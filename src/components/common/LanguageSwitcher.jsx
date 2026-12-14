import React from 'react';
import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher({ className = "" }) {
  const { i18n } = useTranslation();

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className={`flex gap-0.5 bg-white/10 rounded-lg p-0.5 ${className}`}>
      <button 
        type="button"
        lang="es"
        aria-label="Español"
        aria-pressed={i18n.language.startsWith('es')}
        onClick={() => changeLanguage('es')}
        className={`min-w-11 h-11 md:min-w-9 md:h-8 px-2 text-xs font-bold rounded transition-colors cursor-pointer ${
          i18n.language.startsWith('es') 
            ? 'bg-primary text-white shadow-sm' 
            : 'text-neutral-dark/60 hover:text-primary hover:bg-white/50'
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
        className={`min-w-11 h-11 md:min-w-9 md:h-8 px-2 text-xs font-bold rounded transition-colors cursor-pointer ${
          i18n.language.startsWith('en') 
            ? 'bg-primary text-white shadow-sm' 
            : 'text-neutral-dark/60 hover:text-primary hover:bg-white/50'
        }`}
      >
        EN
      </button>
    </div>
  );
}
