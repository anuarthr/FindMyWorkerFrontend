// src/i18n/index.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import es from './locales/es.json';

const STORAGE_KEY = 'i18nextLng';

// Un enlace compartido puede traer el idioma: `/?lang=en`
const getLinkLanguage = () => {
  const asked = new URLSearchParams(window.location.search).get('lang');
  return ['es', 'en'].includes(asked) ? asked : null;
};

// Español salvo que la persona haya elegido inglés antes. El almacenamiento
// puede estar bloqueado (modo privado): entonces el idioma dura lo que la visita.
const getSavedLanguage = () => {
  try {
    return localStorage.getItem(STORAGE_KEY)?.startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
};

// Lo que leen el navegador y los lectores de pantalla para pronunciar y traducir
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      es: { translation: es }
    },
    // Con `lng` el detector no decide el idioma, solo guarda el que se elige
    lng: getLinkLanguage() ?? getSavedLanguage(),
    fallbackLng: 'es',
    detection: {
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage']
    },
    interpolation: {
      escapeValue: false 
    }
  });

export default i18n;
