/**
 * @fileoverview Language context provider for kiosk multi-language support.
 * Manages language selection and page translation using Google Translate API.
 * @module contexts/LanguageContext
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import { translatePage } from "../utils/translate";

/**
 * Language context type definition.
 * @interface LanguageContextType
 */
interface LanguageContextType {
  /** Two-letter code for the active language. */
  currentLang: string;
  /** Sets the active language and triggers translation. */
  setLanguage: (lang: string) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

/**
 * Provider component that manages language state for the kiosk.
 * Persists language selection to localStorage and auto-translates on change.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - Child components to wrap.
 * @returns {JSX.Element} The provider wrapper.
 */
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

/**
 * Hook to access the language context.
 * Must be used within a LanguageProvider.
 *
 * @returns {LanguageContextType} Language context with currentLang and setLanguage.
 * @throws {Error} If used outside of LanguageProvider.
 *
 * @example
 * const { currentLang, setLanguage } = useLanguage();
 * await setLanguage('es'); // Switch to Spanish
 */
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
