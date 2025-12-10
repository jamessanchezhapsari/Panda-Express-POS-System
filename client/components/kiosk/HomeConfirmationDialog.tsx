/**
 * @fileoverview Home confirmation dialog for kiosk navigation.
 * Warns users before leaving with items in cart.
 * @module components/kiosk/HomeConfirmationDialog
 */

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTextToSpeech } from "@/contexts/TextToSpeechContext";
import { getTranslatedText } from "@/utils/translate";
import { useEffect, useRef } from "react";

/**
 * Props for the HomeConfirmationDialog component.
 * @interface HomeConfirmationDialogProps
 */
interface HomeConfirmationDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler when user confirms leaving. */
  onConfirm: () => void;
  /** Handler when user cancels. */
  onCancel: () => void;
  /** Whether cart has items (affects warning message). */
  hasCart: boolean;
}

export function HomeConfirmationDialog({
  open,
  onConfirm,
  onCancel,
  hasCart,
}: HomeConfirmationDialogProps) {
  const { currentLang } = useLanguage();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const hasSpokenRef = useRef(false);

  // Speak the confirmation message when dialog opens
  useEffect(() => {
    if (open && textToSpeechEnabled && !hasSpokenRef.current) {
      hasSpokenRef.current = true;
      const message = hasCart
        ? "Are you sure you want to go home? Your cart will be cleared."
        : "Are you sure you want to return to the home screen?";

      getTranslatedText(message, currentLang).then((text) => {
        speak(text, true, currentLang);
      });
    }

    if (!open) {
      hasSpokenRef.current = false;
    }
  }, [open, textToSpeechEnabled, speak, currentLang, hasCart]);

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl" data-i18n>
            Return to Home?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-lg pt-2" data-i18n>
            {hasCart
              ? "Are you sure you want to go home? Your cart will be cleared and you'll need to start over."
              : "Are you sure you want to return to the home screen?"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel
            onClick={onCancel}
            className="text-lg py-6 min-w-[120px]"
            data-i18n
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="text-lg py-6 min-w-[120px] bg-red-600 hover:bg-red-700"
            data-i18n
          >
            {hasCart ? "Clear Cart & Go Home" : "Go Home"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
