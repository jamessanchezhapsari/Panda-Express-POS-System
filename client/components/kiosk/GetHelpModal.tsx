/**
 * @fileoverview Help modal for kiosk customer assistance.
 * Provides options to get help or login as employee.
 * @module components/kiosk/GetHelpModal
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTextToSpeech } from "@/contexts/TextToSpeechContext";
import { getTranslatedText, translatePage } from "@/utils/translate";
import helpPandaImage from "../../assets/help-panda.png";

/**
 * Props for the GetHelpModal component.
 * @interface GetHelpModalProps
 */
interface GetHelpModalProps {
  /** Whether the modal is open. */
  isOpen: boolean;
  /** Handler to close the modal. */
  onClose: () => void;
  /** Optional handler to reset kiosk to idle. */
  onResetToIdle?: () => void;
}

/** Modal view states. */
type ModalState = "initial" | "help-coming" | "credentials";

/**
 * Help modal providing customer assistance options.
 * Allows requesting staff help or employee login.
 *
 * @param {GetHelpModalProps} props - Component props.
 * @returns {JSX.Element} The help modal.
 */
export function GetHelpModal({ isOpen, onClose, onResetToIdle }: GetHelpModalProps) {
  const [state, setState] = useState<ModalState>("initial");
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const speechIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const inactivityTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  const { currentLang } = useLanguage();
  const { textToSpeechEnabled, speak, setTextToSpeechEnabled } = useTextToSpeech();

  const playAlertChime = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;

      // Create a pleasant two-tone chime
      const playTone = (frequency: number, startTime: number, duration: number) => {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
        gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
      };

      const now = ctx.currentTime;
      // Play a pleasant alert chime pattern (C5 - E5 - G5)
      playTone(523.25, now, 0.3);        // C5
      playTone(659.25, now + 0.15, 0.3); // E5
      playTone(783.99, now + 0.3, 0.4);  // G5
    } catch (e) {
      console.log("Audio playback not supported");
    }
  }, []);

  const speakHelpMessage = useCallback(async () => {
    const message = await getTranslatedText("Help is on the way!", currentLang);

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(message);

    const langMap: Record<string, string> = {
      en: "en-US",
      es: "es-ES",
      fr: "fr-FR",
      zh: "zh-CN",
    };
    utterance.lang = langMap[currentLang] || "en-US";
    utterance.rate = 0.9;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
  }, [currentLang]);

  const handleClose = useCallback(() => {
    setState("initial");
    setEmployeeId("");
    setPassword("");
    setError("");
    if (speechIntervalRef.current) {
      clearInterval(speechIntervalRef.current);
      speechIntervalRef.current = null;
    }
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
      inactivityTimeoutRef.current = null;
    }
    window.speechSynthesis.cancel();
    onClose();
  }, [onClose]);

  const handleTimeoutReset = useCallback(() => {
    setState("initial");
    setEmployeeId("");
    setPassword("");
    setError("");
    if (speechIntervalRef.current) {
      clearInterval(speechIntervalRef.current);
      speechIntervalRef.current = null;
    }
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
      inactivityTimeoutRef.current = null;
    }
    window.speechSynthesis.cancel();
    onClose();
    if (onResetToIdle) {
      onResetToIdle();
    }
  }, [onClose, onResetToIdle]);

  const handleGetHelpClick = () => {
    setState("help-coming");
  };

  useEffect(() => {
    if (state === "help-coming") {
      playAlertChime();
      speakHelpMessage();

      speechIntervalRef.current = setInterval(() => {
        speakHelpMessage();
        playAlertChime();
      }, 5000);

      // Auto-close after 1 minute if no interaction
      inactivityTimeoutRef.current = setTimeout(() => {
        handleTimeoutReset();
      }, 60000);
    }

    return () => {
      if (speechIntervalRef.current) {
        clearInterval(speechIntervalRef.current);
        speechIntervalRef.current = null;
      }
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
        inactivityTimeoutRef.current = null;
      }
      window.speechSynthesis.cancel();
    };
  }, [state, currentLang]);

  // Translate modal content when it opens or state changes
  useEffect(() => {
    if (isOpen && currentLang !== "en") {
      setTimeout(() => translatePage(currentLang), 100);
    }
  }, [isOpen, state, currentLang]);

  const handleHelpScreenClick = () => {
    setState("credentials");
    if (speechIntervalRef.current) {
      clearInterval(speechIntervalRef.current);
      speechIntervalRef.current = null;
    }
    window.speechSynthesis.cancel();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await authFetch(API_ENDPOINTS.AUTH.LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ employee_id: employeeId.trim(), password }),
      });

      const body = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setError("Invalid employee ID or password.");
        return;
      }
      if (res.status === 400) {
        setError("Please enter both fields.");
        return;
      }
      if (!res.ok) {
        setError(body.error || "Server error");
        return;
      }

      // Disable TTS when employee resolves the help request
      setTextToSpeechEnabled(false);

      handleClose();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
      setPassword("");
    }
  };

  const handleTTSButtonClick = useCallback((buttonId: string, text: string, action: () => void) => {
    if (!textToSpeechEnabled) {
      action();
      return;
    }

    const currentCount = clickCountRef.current[buttonId] || 0;
    clickCountRef.current[buttonId] = currentCount + 1;

    if (clickCountRef.current[buttonId] === 1) {
      getTranslatedText(text, currentLang).then((translatedText) => {
        speak(translatedText, true, currentLang);
      });

      if (clickTimeoutRef.current[buttonId]) {
        clearTimeout(clickTimeoutRef.current[buttonId]);
      }

      clickTimeoutRef.current[buttonId] = setTimeout(() => {
        clickCountRef.current[buttonId] = 0;
      }, 500);
    } else if (clickCountRef.current[buttonId] === 2) {
      if (clickTimeoutRef.current[buttonId]) {
        clearTimeout(clickTimeoutRef.current[buttonId]);
      }
      clickCountRef.current[buttonId] = 0;
      action();
    }
  }, [textToSpeechEnabled, speak, currentLang]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center get-help-modal"
      onClick={(e) => e.stopPropagation()}
    >
      {state === "initial" && (
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 text-center shadow-2xl">
            <img
              src={helpPandaImage}
              alt="Panda mascot"
              className="w-48 h-48 mx-auto mb-6 object-contain"
            />
            <h2 className="text-3xl font-bold text-gray-900 mb-4" data-i18n>
              Need Assistance?
            </h2>
            <p className="text-lg text-gray-600 mb-8" data-i18n>
              Tap the button below to call for help. A team member will assist you shortly.
            </p>
            <div className="flex gap-4">
              <Button
                onClick={() => handleTTSButtonClick("cancel", "Cancel", () => {
                  setState("initial");
                  onClose();
                })}
                variant="outline"
                className="flex-1 h-14 text-lg border-2"
              >
                <span data-i18n>Cancel</span>
              </Button>
              <Button
                onClick={() => handleTTSButtonClick("call-help", "Call for Help", handleGetHelpClick)}
                className="flex-1 h-14 text-lg bg-[#C8102E] hover:bg-[#A00E25] text-white"
              >
                <span data-i18n>Call for Help</span>
              </Button>
            </div>
          </div>
        )}

        {state === "help-coming" && (
          <div
            className="w-full h-full flex items-center justify-center cursor-pointer help-flashing-bg"
            onClick={handleHelpScreenClick}
          >
            <div className="bg-white rounded-3xl p-12 max-w-2xl w-full mx-4 text-center shadow-2xl help-flashing-content">
              <img
                src={helpPandaImage}
                alt="Panda mascot"
                className="w-64 h-64 mx-auto mb-8 object-contain"
              />
              <h1 className="text-5xl font-bold text-[#C8102E] mb-6 help-text-flash" data-i18n>
                Help is on the way!
              </h1>
              <p className="text-xl text-gray-600" data-i18n>
                A team member will be with you shortly.
              </p>
            </div>
          </div>
        )}

        {state === "credentials" && (
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="text-center mb-6">
              <img
                src={helpPandaImage}
                alt="Panda mascot"
                className="w-24 h-24 mx-auto mb-4 object-contain"
              />
              <h2 className="text-2xl font-bold text-gray-900">
                Employee Authentication
              </h2>
              <p className="text-gray-600 mt-2">
                Enter your credentials to dismiss the help request.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="help-employeeId">Employee ID</Label>
                <Input
                  id="help-employeeId"
                  type="text"
                  inputMode="numeric"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter your employee ID"
                  className="h-14 text-lg"
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="help-password">Password</Label>
                <Input
                  id="help-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-14 text-lg"
                  required
                />
              </div>

              {error && (
                <div className="text-red-600 text-center p-3 bg-red-50 rounded-md">
                  {error}
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  onClick={() => handleTTSButtonClick("back", "Back", () => setState("help-coming"))}
                  variant="outline"
                  className="flex-1 h-14 text-lg border-2"
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 h-14 text-lg bg-[#C8102E] hover:bg-[#A00E25] text-white"
                >
                  {loading ? "Verifying..." : "Resolve"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
  );
}
