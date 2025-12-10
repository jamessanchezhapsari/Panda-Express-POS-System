import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from "react";

interface TextToSpeechContextType {
  textToSpeechEnabled: boolean;
  setTextToSpeechEnabled: (value: boolean) => void;
  isSpeaking: boolean;
  speak: (text: string, interruptCurrent?: boolean, lang?: string) => void;
  stopSpeaking: () => void;
  resetToDefaults: () => void;
}

const TextToSpeechContext = createContext<TextToSpeechContextType | undefined>(undefined);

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

export function useTextToSpeech() {
  const context = useContext(TextToSpeechContext);
  if (context === undefined) {
    throw new Error("useTextToSpeech must be used within a TextToSpeechProvider");
  }
  return context;
}
