import { ScrollArea } from "./ui/scroll-area";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import { Trash2, Edit, Plus, Minus } from "lucide-react";
import { Product } from "./ProductCard";
import { ComboSelection } from "./ComboBuilder";
import { useEffect } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { translatePage } from "../utils/translate";

// Helper function to determine if an entree is premium based on price
const isPremiumEntree = (entree: Product, allEntrees: Product[]): boolean => {
  if (allEntrees.length === 0) return false;

  // Calculate the average price of all entrees
  const totalPrice = allEntrees.reduce((sum, e) => sum + e.price, 0);
  const averagePrice = totalPrice / allEntrees.length;

  // An entree is premium if its price is significantly above average
  // Using a threshold of 15% above average price
  const premiumThreshold = averagePrice * 1.15;

  return entree.price > premiumThreshold;
};

interface CartItem {
  product: Product;
  quantity: number;
  comboSelections?: ComboSelection;
}

interface CurrentOrderProps {
  items: CartItem[];
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
  onClearOrder: () => void;
  onEditCombo?: (index: number) => void;
  onUpdateQuantity?: (index: number, newQuantity: number) => void;
  entrees?: Product[]; // Add entrees list to determine premium status
}

export function CurrentOrder({ items, onRemoveItem, onCheckout, onClearOrder, onEditCombo, onUpdateQuantity, entrees = [] }: CurrentOrderProps) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const { currentLang } = useLanguage();

  useEffect(() => {
    try {
      translatePage(currentLang);
    } catch (err) {
      // ignore translation errors in UI
    }
  }, [currentLang]);

  return (
    <div className="h-full flex flex-col bg-muted/30 border-l overflow-hidden">
      <div className="px-4 py-3 border-b bg-background shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h2 data-i18n>Current Order</h2>
          {items.length > 0 && (
            <Button
              variant="outline"
              size="default"
              className="h-12 px-4"
              onClick={onClearOrder}
            >
              <span data-i18n>Clear</span>
            </Button>
          )}
        </div>
        <p className="text-muted-foreground text-lg">
          {totalItems} {totalItems === 1 ? 'item' : 'items'}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-center text-lg" data-i18n>
          No items in order
        </div>
      ) : (
        <>
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-4 space-y-4">
              {items.map((item, index) => (
                <div key={`${item.product.id}-${index}`} className="bg-background rounded-lg p-4 space-y-2">
                  <div className="flex gap-4">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-20 h-20 object-contain rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <h4 className="line-clamp-2 text-base">{item.product.name}</h4>
                          {item.comboSelections && (
                            <div className="text-sm text-muted-foreground mt-2">
                              {/* Display sides (support multiple) */}
                              {(item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : [])).map((side, i) => (
                                <p key={`side-${i}`}>• {side.name}</p>
                              ))}
                              {/* Display entrees */}
                              {item.comboSelections.entrees.map((entree, i) => (
                                <p key={i}>
                                  • {entree.name}
                                  {isPremiumEntree(entree, entrees) && (
                                    <Badge variant="outline" className="ml-1 text-xs">Premium</Badge>
                                  )}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          {item.comboSelections && onEditCombo && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-12 w-12"
                              onClick={() => onEditCombo(index)}
                            >
                              <Edit className="w-5 h-5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-12 w-12"
                            onClick={() => onRemoveItem(item.product.id)}
                          >
                            <Trash2 className="w-5 h-5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        {onUpdateQuantity ? (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-11 w-11"
                              onClick={() => onUpdateQuantity(index, Math.max(1, item.quantity - 1))}
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <span className="text-base min-w-[3ch] text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-11 w-11"
                              onClick={() => onUpdateQuantity(index, item.quantity + 1)}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-base text-muted-foreground">Qty: {item.quantity}</span>
                        )}
                        <span className="text-lg">${(item.product.price * item.quantity).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="shrink-0 border-t bg-background p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-muted-foreground text-lg">
                <span data-i18n>Subtotal</span>
                <span>${totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground text-lg">
                <span data-i18n>Tax (8.25%)</span>
                <span>${(totalPrice * 0.0825).toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-2xl">
                <span data-i18n>Total</span>
                <span>${(totalPrice * 1.0825).toFixed(2)}</span>
              </div>
            </div>

            <Button
              onClick={onCheckout}
              className="w-full h-14 text-lg"
              size="lg"
              disabled={items.length === 0}
            >
              <span data-i18n>Complete Order</span>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
