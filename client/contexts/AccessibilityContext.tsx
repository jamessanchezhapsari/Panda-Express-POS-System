import { createContext, useContext, useState, useEffect, ReactNode } from "react";

/**
 * Accessibility preferences tracked for kiosk experiences.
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
  /** Restores all accessibility preferences to defaults. */
  resetToDefaults: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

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

  const textSizeLabels = ["Normal", "Large", "Extra Large"];
  const maxTextSize = textSizeLabels.length - 1;

  const resetToDefaults = () => {
    setHighContrast(false);
    setColorBlindMode(false);
    setTextSize(0);
    localStorage.setItem("accessibility-high-contrast", "false");
    localStorage.setItem("accessibility-color-blind", "false");
    localStorage.setItem("accessibility-text-size", "0");
  };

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
        resetToDefaults,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return context;
}
