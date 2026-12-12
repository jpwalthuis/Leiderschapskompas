"use client";

import { LANGUAGES, LANGUAGE_NAMES } from "@/i18n";
import { useLanguage, useSetLanguage } from "@/i18n/context";

/** Lets the viewer pick the language. Each name is written in its own language, so no label needs translating. */
export function LanguageSwitch() {
  const language = useLanguage();
  const setLanguage = useSetLanguage();
  return (
    <div className="language-switch" role="group" aria-label="Language">
      {LANGUAGES.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === language} onClick={() => setLanguage(l)}>
          {LANGUAGE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
