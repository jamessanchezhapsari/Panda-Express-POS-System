import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { AlertCircle, Clock } from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext";
import { translatePage } from "../../utils/translate";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";

interface InactivityModalProps {
  open: boolean;
  onInteract: () => void;
  onTimeout: () => void;
}

export function InactivityModal({ open, onInteract, onTimeout }: InactivityModalProps) {
  const [countdown, setCountdown] = useState(60);
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const dialogClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  // Translate modal when it opens
  useEffect(() => {
    if (open && currentLang !== "en") {
      setTimeout(() => {
        translatePage(currentLang);
      }, 100);
    }
  }, [open, currentLang]);

  // Announce when modal opens
  useEffect(() => {
    if (open && textToSpeechEnabled) {
      const translations: Record<string, string> = {
        en: "Are you still there?",
        es: "¿Sigues ahí?",
        fr: "Êtes-vous toujours là?",
        zh: "你还在吗？"
      };
      const message = translations[currentLang] || translations.en;
      speak(message, true, currentLang);
    }
  }, [open, textToSpeechEnabled, speak, currentLang]);

  useEffect(() => {
    if (!open) {
      setCountdown(10);
      return;
    }

    console.log("[InactivityModal] Modal opened, starting countdown");

    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          console.log("[InactivityModal] Countdown reached 0, calling onTimeout");
          clearInterval(interval);
          onTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [open, onTimeout]);

  const handleInteract = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setCountdown(60);
    onInteract();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) { setCountdown(60); onInteract(); } }}>
      <DialogContent
        className={`${dialogClasses} w-full sm:max-w-xl p-0 flex flex-col pointer-events-none min-h-0 max-h-[90vh] overflow-y-auto`}
        style={{ maxHeight: 'min(90vh, 700px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="border-b p-6 shrink-0">
          <DialogTitle className="text-2xl text-center" data-i18n>Are you there?</DialogTitle>
          <DialogDescription className="sr-only" data-i18n>
            You have been inactive. Click the button below to continue your order.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center p-8 pointer-events-auto">
          <div className="max-w-md w-full text-center space-y-6">
            {/* Alert Icon */}
            <div className="w-24 h-24 mx-auto rounded-full bg-yellow-100 flex items-center justify-center">
              <AlertCircle className="w-12 h-12 text-yellow-600" />
            </div>

            {/* Message */}
            <div className="space-y-3">
              <h2 className="text-3xl font-bold" data-i18n>We missed you!</h2>
              <p className="text-lg text-muted-foreground" data-i18n>
                It looks like you haven't interacted with the screen in a while.
              </p>
            </div>

            {/* Countdown Card */}
            <Card className="p-6 bg-red-50 border-red-200">
              <div className="flex items-center justify-center gap-3 mb-2">
                <Clock className="w-5 h-5 text-red-600" />
                <span className="text-muted-foreground" data-i18n>Returning to home in</span>
              </div>
              <div className="text-5xl font-bold text-red-600 text-center">
                {countdown}s
              </div>
            </Card>

            {/* Action Button */}
            <Button
              size="lg"
              className="w-full h-16 text-xl font-bold pointer-events-auto"
              onClick={handleInteract}
              data-i18n
            >
              I am here!
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
