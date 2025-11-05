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
    <div className="fixed bottom-0 left-0 right-0 p-6 bg-background border-t">
      <Button 
        size="lg" 
        className="w-full h-16 text-[20px] gap-3 relative"
        onClick={onClick}
      >
        <ShoppingCart className="w-6 h-6" />
        View Cart
        <Badge className="ml-auto bg-background text-primary">{itemCount}</Badge>
        <span className="ml-2">${total.toFixed(2)}</span>
      </Button>
    </div>
  );
}

