/**
 * @fileoverview Cart sheet component for quick order review.
 * Displays cart items, totals, and checkout action for the cashier flow.
 * @module components/CartSheet
 */

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from "./ui/sheet";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { ShoppingCart, Trash2 } from "lucide-react";
import { Product } from "./ProductCard";
import { useEffect } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { translatePage } from "../utils/translate";

/**
 * Item displayed in the cart sheet.
 */
interface CartItem {
  /** Product being purchased. */
  product: Product;
  /** Quantity of the product in the cart. */
  quantity: number;
}

/**
 * Props for the cart sheet component.
 */
interface CartSheetProps {
  /** Items currently in the customer's cart. */
  items: CartItem[];
  /** Removes a specific item from the cart. */
  onRemoveItem: (productId: string) => void;
  /** Initiates the checkout workflow. */
  onCheckout: () => void;
}

/**
 * Sliding cart panel for the cashier experience.
 * Shows a summary of items with quantity and total, and a checkout button.
 *
 * @param {CartSheetProps} props - Component props.
 * @returns {JSX.Element} The cart sheet UI.
 */
export function CartSheet({ items, onRemoveItem, onCheckout }: CartSheetProps) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const { currentLang } = useLanguage();

  useEffect(() => {
    try {
      translatePage(currentLang);
    } catch (err) {
      // ignore
    }
  }, [currentLang]);

  return (
    <Sheet>
        <SheetTrigger asChild>
        <Button variant="outline" className="relative">
          <ShoppingCart className="w-4 h-4 mr-2" />
          <span data-i18n>Cart</span>
          {totalItems > 0 && (
            <Badge className="ml-2 px-2 py-0.5">{totalItems}</Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle data-i18n>Shopping Cart</SheetTitle>
          <SheetDescription data-i18n>
            Review your items and proceed to checkout
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground" data-i18n>
            Your cart is empty
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="flex gap-4">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h4>{product.name}</h4>
                      <p className="text-muted-foreground" data-i18n>Qty: {quantity}</p>
                      <p className="text-primary">${(product.price * quantity).toFixed(2)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveItem(product.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="space-y-4 pt-4">
              <Separator />
              <div className="flex justify-between">
                <span data-i18n>Total</span>
                <span>${totalPrice.toFixed(2)}</span>
              </div>
              <Button className="w-full" onClick={onCheckout}>
                <span data-i18n>Proceed to Checkout</span>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
