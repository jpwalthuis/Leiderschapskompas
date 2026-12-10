"use client";

/** The viewer's language for client components. Set once at the top of the page (layout or demo entry point). */
import { createContext, useCallback, useContext } from "react";
import { DEFAULT_LANGUAGE, t, type Language } from "./index";

const LanguageContext = createContext<Language>(DEFAULT_LANGUAGE);

export function LanguageProvider({ language, children }: { language: Language; children: React.ReactNode }) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): Language {
  return useContext(LanguageContext);
}

/** Translation function bound to the viewer's language. */
export function useT() {
  const language = useLanguage();
  return useCallback((key: string, values?: Record<string, string | number>) => t(key, values, language), [language]);
}
