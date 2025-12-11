/**
 * @fileoverview Accessibility context for kiosk experiences.
 * Persists and exposes high contrast, color-blind, text size, and keyboard nav preferences.
 * @module contexts/AccessibilityContext
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

/**
 * Accessibility preferences tracked for kiosk experiences.
 * @interface AccessibilityContextType
 */
interface AccessibilityContextType {
  /** Enables high contrast colors. */
  highContrast: boolean;
  /** Sets whether high contrast mode is active. */
  setHighContrast: (value: boolean) => void;
  /** Toggles color-blind friendly palette. */
  colorBlindMode: boolean;
  /** Sets whether color-blind mode is active. */
  setColorBlindMode: (value: boolean) => void;
  /** Index of the currently selected text size. */
  textSize: number;
  /** Updates the text size preference. */
  setTextSize: (value: number) => void;
  /** Display labels corresponding to text sizes. */
  textSizeLabels: string[];
  /** Maximum allowed text size index. */
  maxTextSize: number;
  keyboardNavigation: boolean;
  setKeyboardNavigation: (value: boolean) => void;
  focusVisible: boolean;
  setFocusVisible: (value: boolean) => void;
  /** Restores all accessibility preferences to defaults. */
  resetToDefaults: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

/**
 * Provider for kiosk accessibility preferences with localStorage persistence.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Child components to wrap.
 * @returns {JSX.Element} Provider wrapper supplying accessibility settings.
 */
export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [highContrast, setHighContrast] = useState(() => {
    const saved = localStorage.getItem("accessibility-high-contrast");
    return saved === "true";
  });

  const [colorBlindMode, setColorBlindMode] = useState(() => {
    const saved = localStorage.getItem("accessibility-color-blind");
    return saved === "true";
  });

  const [textSize, setTextSize] = useState(() => {
    const saved = localStorage.getItem("accessibility-text-size");
    return saved ? parseInt(saved, 10) : 0;
  });

  const [keyboardNavigation, setKeyboardNavigation] = useState(() => {
    const saved = localStorage.getItem("accessibility-keyboard-nav");
    return saved === "true";
  });

  const [focusVisible, setFocusVisible] = useState(() => {
    const saved = localStorage.getItem("accessibility-focus-visible");
    // Default to true for better accessibility
    return saved !== "false";
  });

  const textSizeLabels = ["Normal", "Large", "Extra Large"];
  const maxTextSize = textSizeLabels.length - 1;

  const resetToDefaults = useCallback(() => {
    setHighContrast(false);
    setColorBlindMode(false);
    setTextSize(0);
    setKeyboardNavigation(false);
    setFocusVisible(true);
    localStorage.setItem("accessibility-high-contrast", "false");
    localStorage.setItem("accessibility-color-blind", "false");
    localStorage.setItem("accessibility-text-size", "0");
    localStorage.setItem("accessibility-keyboard-nav", "false");
    localStorage.setItem("accessibility-focus-visible", "true");
  }, []);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("accessibility-high-contrast", String(highContrast));
  }, [highContrast]);

  useEffect(() => {
    localStorage.setItem("accessibility-color-blind", String(colorBlindMode));
  }, [colorBlindMode]);

  useEffect(() => {
    localStorage.setItem("accessibility-text-size", String(textSize));
  }, [textSize]);

  useEffect(() => {
    localStorage.setItem("accessibility-keyboard-nav", String(keyboardNavigation));
  }, [keyboardNavigation]);

  useEffect(() => {
    localStorage.setItem("accessibility-focus-visible", String(focusVisible));
  }, [focusVisible]);

  // Apply enhanced focus styles only when keyboard navigation is explicitly enabled
  useEffect(() => {
    if (keyboardNavigation) {
      document.body.classList.add("keyboard-navigation");
    } else {
      document.body.classList.remove("keyboard-navigation");
    }
  }, [keyboardNavigation]);

  return (
    <AccessibilityContext.Provider
      value={{
        highContrast,
        setHighContrast,
        colorBlindMode,
        setColorBlindMode,
        textSize,
        setTextSize,
        textSizeLabels,
        maxTextSize,
        keyboardNavigation,
        setKeyboardNavigation,
        focusVisible,
        setFocusVisible,
        resetToDefaults,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

/**
 * Hook to access the accessibility context.
 *
 * @returns {AccessibilityContextType} Accessibility preferences and setters.
 * @throws If used outside AccessibilityProvider.
 */
export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return context;
}
