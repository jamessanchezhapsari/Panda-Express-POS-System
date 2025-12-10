import React, { createContext, useContext, useState, useEffect } from "react";
import { translatePage } from "../utils/translate";

/**
 * Language context used to manage kiosk translations.
 */
interface LanguageContextType {
  /** Two-letter code for the active language. */
  currentLang: string;
  /** Sets the active language and triggers translation. */
  setLanguage: (lang: string) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLang, setCurrentLang] = useState(() => {
    // Initialize from localStorage
    if (typeof window !== "undefined") {
      return localStorage.getItem("kiosk-language") || "en";
    }
    return "en";
  });

  const setLanguage = async (lang: string) => {
    if (lang === currentLang) return;
    setCurrentLang(lang);
    // Persist to localStorage
    localStorage.setItem("kiosk-language", lang);
    await translatePage(lang);
  };

  // Initialize translation on mount if language is not English
  // Initialize translation whenever currentLang changes (including mount)
  useEffect(() => {
    if (currentLang !== "en") {
      translatePage(currentLang);
    }
  }, [currentLang]);

  return (
    <LanguageContext.Provider value={{ currentLang, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
