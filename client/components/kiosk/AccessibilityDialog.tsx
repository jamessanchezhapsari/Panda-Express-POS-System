/**
 * @fileoverview Accessibility settings dialog for kiosk.
 * Provides controls for contrast, text size, and screen reader.
 * @module components/kiosk/AccessibilityDialog
 */

import { useEffect, useRef } from "react";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";

/**
 * Props for the AccessibilityDialog component.
 * @interface AccessibilityDialogProps
 */
interface AccessibilityDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to close the dialog. */
  onClose: () => void;
}

/**
 * Accessibility settings dialog with visual and audio options.
 * Controls high contrast, color blind mode, text size, and TTS.
 *
 * @param {AccessibilityDialogProps} props - Component props.
 * @returns {JSX.Element} The accessibility dialog.
 */
export default function AccessibilityDialog({ open, onClose }: AccessibilityDialogProps) {
  const {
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
  } = useAccessibility();

  const {
    textToSpeechEnabled,
    setTextToSpeechEnabled,
  } = useTextToSpeech();

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Focus trap and keyboard navigation for the dialog
  useEffect(() => {
    if (open) {
      // Store the previously focused element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Focus the first button after a brief delay
      const timer = setTimeout(() => {
        const firstButton = dialogRef.current?.querySelector('button');
        firstButton?.focus();
      }, 50);

      return () => clearTimeout(timer);
    } else {
      // Restore focus when dialog closes
      previousActiveElement.current?.focus();
    }
  }, [open]);

  // Handle keyboard events for the dialog
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusableElements = dialog.querySelectorAll<HTMLElement>(
          'button, [tabindex]:not([tabindex="-1"])'
        );
        const focusable = Array.from(focusableElements).filter(
          el => !el.hasAttribute('disabled') && el.offsetParent !== null
        );

        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="accessibility-dialog-title"
    >
      <div
        ref={dialogRef}
        className="bg-white rounded-3xl p-6 max-w-2xl w-full mx-8 shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto flex-1 min-h-0 pr-2">
          <h2 id="accessibility-dialog-title" className="text-4xl font-bold text-black mb-6" data-i18n>
            Accessibility Options
          </h2>

          <div className="space-y-4" role="group" aria-label="Accessibility settings">

            {/* TEXT-TO-SPEECH */}
            <button
              onClick={() => setTextToSpeechEnabled(!textToSpeechEnabled)}
              className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-pressed={textToSpeechEnabled}
              aria-describedby="tts-description"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold" data-i18n>
                    Text to Speech
                  </div>
                  <div id="tts-description" className="text-white/70" data-i18n>
                    Audio reading of text and buttons
                  </div>
                </div>
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                    textToSpeechEnabled ? "bg-green-500" : "bg-neutral-600"
                  }`}
                  aria-hidden="true"
                >
                  <span className="text-2xl">{textToSpeechEnabled ? "✓" : "○"}</span>
                </div>
              </div>
            </button>

            {/* KEYBOARD NAVIGATION */}
            <button
              onClick={() => setKeyboardNavigation(!keyboardNavigation)}
              className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-pressed={keyboardNavigation}
              aria-describedby="keyboard-nav-description"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold" data-i18n>
                    Keyboard Navigation
                  </div>
                  <div id="keyboard-nav-description" className="text-white/70" data-i18n>
                    Enhanced focus indicators for keyboard users
                  </div>
                </div>
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                    keyboardNavigation ? "bg-green-500" : "bg-neutral-600"
                  }`}
                  aria-hidden="true"
                >
                  <span className="text-2xl">{keyboardNavigation ? "✓" : "○"}</span>
                </div>
              </div>
            </button>

            {/* HIGH CONTRAST */}
            <button
              onClick={() => setHighContrast(!highContrast)}
              className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-pressed={highContrast}
              aria-describedby="high-contrast-description"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold" data-i18n>
                    High Contrast Mode
                  </div>
                  <div id="high-contrast-description" className="text-white/70" data-i18n>
                    Better visibility for low vision
                  </div>
                </div>
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                    highContrast ? "bg-green-500" : "bg-neutral-600"
                  }`}
                  aria-hidden="true"
                >
                  <span className="text-2xl">{highContrast ? "✓" : "○"}</span>
                </div>
              </div>
            </button>

            {/* COLOR BLIND MODE */}
            <button
              onClick={() => setColorBlindMode(!colorBlindMode)}
              className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-pressed={colorBlindMode}
              aria-describedby="color-blind-description"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold" data-i18n>
                    Color Blind Mode
                  </div>
                  <div id="color-blind-description" className="text-white/70" data-i18n>
                    Adjusted colors for color blindness
                  </div>
                </div>
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                    colorBlindMode ? "bg-green-500" : "bg-neutral-600"
                  }`}
                  aria-hidden="true"
                >
                  <span className="text-2xl">{colorBlindMode ? "✓" : "○"}</span>
                </div>
              </div>
            </button>

            {/* TEXT SIZE */}
            <div
              className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left"
              role="group"
              aria-labelledby="text-size-label"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div id="text-size-label" className="text-2xl font-bold" data-i18n>
                    Text Size
                  </div>
                  <div className="text-white/70" data-i18n>
                    Increase text size for readability
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Decrease */}
                  <button
                    onClick={() => setTextSize(Math.max(0, textSize - 1))}
                    disabled={textSize === 0}
                    className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                    aria-label="Decrease text size"
                  >
                    <span className="text-4xl font-mono" aria-hidden="true">-</span>
                  </button>

                  {/* Label */}
                  <div
                    className="w-32 text-center text-xl font-bold"
                    data-i18n
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {textSizeLabels[textSize]}
                  </div>

                  {/* Increase */}
                  <button
                    onClick={() => setTextSize(Math.min(maxTextSize, textSize + 1))}
                    disabled={textSize === maxTextSize}
                    className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                    aria-label="Increase text size"
                  >
                    <span className="text-4xl font-mono" aria-hidden="true">+</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4">
          <button
            onClick={onClose}
            className="w-full bg-[#C8102E] text-white rounded-2xl p-6 text-2xl font-bold hover:scale-[1.02] transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            data-i18n
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
