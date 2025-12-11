/**
 * @fileoverview Floating cart button for kiosk interface.
 * Shows item count and total price with click to view cart.
 * @module components/kiosk/CartButton
 */

import { Button } from "../ui/button";
import { ShoppingCart } from "lucide-react";
import { Badge } from "../ui/badge";
import { useLanguage } from "../../contexts/LanguageContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useTTSButton } from "../../hooks/useTTSButton";

/**
 * Props for the CartButton component.
 * @interface CartButtonProps
 */
interface CartButtonProps {
  /** Number of items in cart. */
  itemCount: number;
  /** Total price of cart. */
  total: number;
  /** Click handler to view cart. */
  onClick: () => void;
}

/** Translation strings for cart button. */
const dynamicTranslations: Record<string, Record<string, string>> = {
  "View Cart": { es: "Ver Carrito", fr: "Voir le Panier", zh: "查看购物车" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

/**
 * Floating cart button for kiosk UI with TTS support.
 * Announces on first click when TTS is enabled, opens cart on second click.
 *
 * @param {CartButtonProps} props - Component props.
 * @returns {JSX.Element} The cart button UI.
 */
export function CartButton({ itemCount, total, onClick }: CartButtonProps) {
  const { currentLang } = useLanguage();
  const { textToSpeechEnabled } = useTextToSpeech();

  const cartContent = `${itemCount} item${itemCount !== 1 ? 's' : ''} in cart. Total: ${total.toFixed(2)} dollars`;
  const handleClick = useTTSButton(onClick, cartContent);

  if (itemCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
      <Button
        size="lg"
        className="w-full h-14 text-base gap-3 relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] hover:from-[#A00E25] hover:to-[#C8102E] text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        onClick={handleClick}
        aria-label={`View cart. ${itemCount} item${itemCount !== 1 ? 's' : ''}, total $${total.toFixed(2)}`}
      >
        <ShoppingCart className="w-5 h-5" aria-hidden="true" />
        {translateDynamicString("View Cart", currentLang)}
        <Badge className="ml-auto bg-white text-[#C8102E]" aria-hidden="true">{itemCount}</Badge>
        <span className="ml-2 font-bold" aria-hidden="true">${total.toFixed(2)}</span>
      </Button>
    </div>
  );
}
