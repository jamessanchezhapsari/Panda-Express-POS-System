import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

interface AccessibilityContextType {
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  colorBlindMode: boolean;
  setColorBlindMode: (value: boolean) => void;
  textSize: number;
  setTextSize: (value: number) => void;
  textSizeLabels: string[];
  maxTextSize: number;
  keyboardNavigation: boolean;
  setKeyboardNavigation: (value: boolean) => void;
  focusVisible: boolean;
  setFocusVisible: (value: boolean) => void;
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

  // Apply enhanced focus styles when keyboard navigation is enabled
  useEffect(() => {
    if (keyboardNavigation || focusVisible) {
      document.body.classList.add("keyboard-navigation");
    } else {
      document.body.classList.remove("keyboard-navigation");
    }
  }, [keyboardNavigation, focusVisible]);

  // Detect keyboard vs mouse usage for focus visibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        document.body.classList.add("keyboard-navigation");
      }
    };

    const handleMouseDown = () => {
      if (!keyboardNavigation && !focusVisible) {
        document.body.classList.remove("keyboard-navigation");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleMouseDown);
    };
  }, [keyboardNavigation, focusVisible]);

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

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return context;
}
