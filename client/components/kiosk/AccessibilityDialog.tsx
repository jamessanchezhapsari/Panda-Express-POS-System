import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";

interface AccessibilityDialogProps {
  open: boolean;
  onClose: () => void;
}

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
  } = useAccessibility();

  const {
    textToSpeechEnabled,
    setTextToSpeechEnabled,
  } = useTextToSpeech();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-8 max-w-2xl w-full mx-8 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-4xl font-bold text-black mb-6" data-i18n>
          Accessibility Options
        </h2>

        <div className="space-y-4">

          {/* TEXT-TO-SPEECH */}
          <button
            onClick={() => setTextToSpeechEnabled(!textToSpeechEnabled)}
            className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-i18n>
                  Text to Speech
                </div>
                <div className="text-white/70" data-i18n>
                  Audio reading of text and buttons
                </div>
              </div>
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                  textToSpeechEnabled ? "bg-green-500" : "bg-neutral-600"
                }`}
              >
                <span className="text-2xl">{textToSpeechEnabled ? "✓" : "○"}</span>
              </div>
            </div>
          </button>

          {/* HIGH CONTRAST */}
          <button
            onClick={() => setHighContrast(!highContrast)}
            className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-i18n>
                  High Contrast Mode
                </div>
                <div className="text-white/70" data-i18n>
                  Better visibility for low vision
                </div>
              </div>
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                  highContrast ? "bg-green-500" : "bg-neutral-600"
                }`}
              >
                <span className="text-2xl">{highContrast ? "✓" : "○"}</span>
              </div>
            </div>
          </button>

          {/* COLOR BLIND MODE */}
          <button
            onClick={() => setColorBlindMode(!colorBlindMode)}
            className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-i18n>
                  Color Blind Mode
                </div>
                <div className="text-white/70" data-i18n>
                  Adjusted colors for color blindness
                </div>
              </div>
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                  colorBlindMode ? "bg-green-500" : "bg-neutral-600"
                }`}
              >
                <span className="text-2xl">{colorBlindMode ? "✓" : "○"}</span>
              </div>
            </div>
          </button>

          {/* TEXT SIZE */}
          <div className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-i18n>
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
                  className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors"
                  aria-label="Decrease text size"
                >
                  <span className="text-4xl font-mono">-</span>
                </button>

                {/* Label */}
                <div className="w-32 text-center text-xl font-bold" data-i18n>
                  {textSizeLabels[textSize]}
                </div>

                {/* Increase */}
                <button
                  onClick={() => setTextSize(Math.min(maxTextSize, textSize + 1))}
                  disabled={textSize === maxTextSize}
                  className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors"
                  aria-label="Increase text size"
                >
                  <span className="text-4xl font-mono">+</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-6 bg-[#C8102E] text-white rounded-2xl p-6 text-2xl font-bold hover:scale-[1.02] transition-all"
          data-i18n
        >
          Close
        </button>
      </div>
    </div>
  );
}
