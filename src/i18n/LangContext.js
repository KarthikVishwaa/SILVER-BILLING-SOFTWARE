import React, { createContext, useContext, useState } from 'react';
import { translations } from './translations';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('sb_lang') || 'en');

  const setLang = (code) => {
    setLangState(code);
    localStorage.setItem('sb_lang', code);
  };

  // t(key) — returns translated string, falls back to English, then the key itself
  const t = (key) => {
    return translations[lang]?.[key] ?? translations['en']?.[key] ?? key;
  };

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}