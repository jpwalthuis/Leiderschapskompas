"use client";

/**
 * The viewer's language for client components. It starts as the language the page was served in (from the browser's
 * preferences) and can be changed with the language switch; the choice is remembered in this browser.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANGUAGE, DIRECTION, isLanguage, t, type Language } from "./index";

const STORAGE_KEY = "lk.language";
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
});

export function LanguageProvider({ language: initial, children }: { language: Language; children: React.ReactNode }) {
  const [language, setCurrent] = useState<Language>(initial);

  // An earlier choice in this browser wins over the browser's preference.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount; storage is not available on the server
      if (isLanguage(stored)) setCurrent(stored);
    } catch {
      // Storage can be blocked; the page then keeps the browser's language.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = DIRECTION[language];
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setCurrent(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered, but it still applies to this visit.
    }
  }, []);

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): Language {
  return useContext(LanguageContext).language;
}

export function useSetLanguage() {
  return useContext(LanguageContext).setLanguage;
}

/** Translation function bound to the viewer's language. */
export function useT() {
  const language = useLanguage();
  return useCallback((key: string, values?: Record<string, string | number>) => t(key, values, language), [language]);
}
