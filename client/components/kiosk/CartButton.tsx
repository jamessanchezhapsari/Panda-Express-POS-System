import { Button } from "../ui/button";
import { ShoppingCart } from "lucide-react";
import { Badge } from "../ui/badge";

interface CartButtonProps {
  itemCount: number;
  total: number;
  onClick: () => void;
}

export function CartButton({ itemCount, total, onClick }: CartButtonProps) {
  if (itemCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
      <Button
        size="lg"
        className="w-full h-14 text-base gap-3 relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] hover:from-[#A00E25] hover:to-[#C8102E] text-white"
        onClick={onClick}
      >
        <ShoppingCart className="w-5 h-5" data-i18n/>
        View Cart
        <Badge className="ml-auto bg-white text-[#C8102E]">{itemCount}</Badge>
        <span className="ml-2 font-bold">${total.toFixed(2)}</span>
      </Button>
    </div>
  );
}
