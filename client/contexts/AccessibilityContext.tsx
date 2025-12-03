import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface AccessibilityContextType {
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  colorBlindMode: boolean;
  setColorBlindMode: (value: boolean) => void;
  textSize: number;
  setTextSize: (value: number) => void;
  textSizeLabels: string[];
  maxTextSize: number;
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
