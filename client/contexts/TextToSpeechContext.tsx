/**
 * @fileoverview Text-to-Speech context for accessibility.
 * Provides speech synthesis controls, state, and persistence.
 * @module contexts/TextToSpeechContext
 */

import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from "react";

/**
 * Shape of the TTS context value.
 * @interface TextToSpeechContextType
 */
interface TextToSpeechContextType {
  /** Whether TTS is enabled. */
  textToSpeechEnabled: boolean;
  /** Setter to enable/disable TTS. */
  setTextToSpeechEnabled: (value: boolean) => void;
  /** Whether the system is currently speaking. */
  isSpeaking: boolean;
  /** Speaks the given text, optionally interrupting current speech. */
  speak: (text: string, interruptCurrent?: boolean, lang?: string) => void;
  /** Stops any active speech. */
  stopSpeaking: () => void;
  /** Resets TTS to defaults and clears persisted state. */
  resetToDefaults: () => void;
}

const TextToSpeechContext = createContext<TextToSpeechContextType | undefined>(undefined);

/**
 * Provider for Text-to-Speech settings and controls.
 * Persists enabled state to localStorage and exposes speech synthesis helpers.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Children to wrap.
 * @returns {JSX.Element} Provider element.
 */
export function TextToSpeechProvider({ children }: { children: ReactNode }) {
  const [textToSpeechEnabled, setTextToSpeechEnabled] = useState(() => {
    const saved = localStorage.getItem("accessibility-tts");
    return saved === "true";
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("accessibility-tts", String(textToSpeechEnabled));
  }, [textToSpeechEnabled]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, interruptCurrent: boolean = true, lang: string = "en") => {
    if (!textToSpeechEnabled || !text.trim()) return;

    if (interruptCurrent) {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);

    // Map language codes to speech synthesis language codes
    const langMap: Record<string, string> = {
      en: "en-US",
      es: "es-ES",
      fr: "fr-FR",
      zh: "zh-CN"
    };
    utterance.lang = langMap[lang] || "en-US";

    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = (event) => {
      console.error("Speech synthesis error:", event.error);
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  }, [textToSpeechEnabled]);

  const resetToDefaults = useCallback(() => {
    setTextToSpeechEnabled(false);
    localStorage.setItem("accessibility-tts", "false");
    stopSpeaking();
  }, [stopSpeaking]);

  return (
    <TextToSpeechContext.Provider
      value={{
        textToSpeechEnabled,
        setTextToSpeechEnabled,
        isSpeaking,
        speak,
        stopSpeaking,
        resetToDefaults,
      }}
    >
      {children}
    </TextToSpeechContext.Provider>
  );
}

/**
 * Hook to access the Text-to-Speech context.
 *
 * @returns {TextToSpeechContextType} TTS context value.
 * @throws If used outside of TextToSpeechProvider.
 */
export function useTextToSpeech() {
  const context = useContext(TextToSpeechContext);
  if (context === undefined) {
    throw new Error("useTextToSpeech must be used within a TextToSpeechProvider");
  }
  return context;
}
