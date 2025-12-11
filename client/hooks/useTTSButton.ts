/**
 * @fileoverview Hook for TTS-aware button interactions.
 * Supports single-click to read and double-click to execute when TTS is enabled.
 * @module hooks/useTTSButton
 */

import { useRef, useCallback } from "react";
import { useTextToSpeech } from "../contexts/TextToSpeechContext";
import { useLanguage } from "../contexts/LanguageContext";
import { getCachedTranslation } from "../utils/translate";

/**
 * Custom hook to handle single-click (read) vs double-click (perform action) when TTS is enabled.
 *
 * @param {() => void} onAction - Callback to run when the action should execute.
 * @param {string} contentToRead - Text to announce on first click.
 * @returns {() => void} Click handler implementing the TTS behavior.
 */
export function useTTSButton(onAction: () => void, contentToRead: string) {
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const { currentLang } = useLanguage();
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const clickCountRef = useRef(0);

  const handleClick = useCallback(() => {
    // If TTS is disabled, perform action immediately on single click
    if (!textToSpeechEnabled) {
      onAction();
      return;
    }

    // TTS is enabled: implement double-click behavior
    clickCountRef.current += 1;

    if (clickCountRef.current === 1) {
      const translatedContent = getCachedTranslation(contentToRead, currentLang);
      console.log(`[useTTSButton] Speaking: "${contentToRead}" -> "${translatedContent}" in ${currentLang}`);
      speak(translatedContent, true, currentLang);

      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }

      clickTimeoutRef.current = setTimeout(() => {
        // If still only 1 click after timeout, reset counter
        clickCountRef.current = 0;
      }, 500); // 500ms window for double-click
    } else if (clickCountRef.current === 2) {
      // Second click within timeout: perform the action
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
      clickCountRef.current = 0;
      onAction();
    }
  }, [textToSpeechEnabled, onAction, contentToRead, speak, currentLang]);

  return handleClick;
}
