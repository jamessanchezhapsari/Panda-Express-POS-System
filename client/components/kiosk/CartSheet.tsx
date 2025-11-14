import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { QuantityStepper } from "./QuantityStepper";
import { Separator } from "../ui/separator";
import { Trash2, Plus } from "lucide-react";
import { CartItem } from "../../types";

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: () => void;
}

export function CartSheet({
  open,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout
}: CartSheetProps) {
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.0825;
  const total = subtotal + tax;

  if (cart.length === 0) {
    return (
      <Sheet open={open} onOpenChange={onClose}>
        <SheetContent side="right" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle data-i18n>Your Cart</SheetTitle>
            <SheetDescription className="sr-only" data-i18n>
              Your shopping cart is empty
            </SheetDescription>
          </SheetHeader>

          <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <div className="text-center max-w-md">
              <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
                <svg className="w-16 h-16 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="mb-4" data-i18n>Your Cart is Empty</h3>
              <p className="text-muted-foreground mb-8" data-i18n>
                Add some delicious items to get started!
              </p>
              <Button size="lg" className="h-14 px-8" onClick={onClose} data-i18n>
                Start Shopping
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col">
        <SheetHeader className="border-b p-6 shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle data-i18n>Your Cart</SheetTitle>
            <Button variant="ghost" size="lg" onClick={onClose} className="h-12" data-i18n>
              Close
            </Button>
          </div>
          <SheetDescription className="sr-only" data-i18n>
            Review and manage items in your cart
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-4">
            {cart.map((item, index) => (
              <Card key={index} className="p-6">
                <div className="flex gap-4">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-24 h-24 object-cover rounded"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4>{item.product.name}</h4>
                        <p className="text-muted-foreground text-[14px]">
                          {item.product.description}
                        </p>
                        {item.comboSelections && (
                          <div className="mt-2 text-[14px]">
                            <p className="text-muted-foreground" data-i18n>
                              Sides: {(item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : [])).map(s => s.name).join(", ")}
                            </p>
                            <p className="text-muted-foreground" data-i18n>
                              Entrees: {item.comboSelections.entrees.map(e => e.name).join(", ")}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="text-[20px]">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <QuantityStepper
                        value={item.quantity}
                        onChange={(qty) => onUpdateQuantity(index, qty)}
                      />
                      <Button
                        variant="ghost"
                        size="lg"
                        className="h-12 text-destructive hover:text-destructive"
                        onClick={() => onRemoveItem(index)}
                      >
                        <Trash2 className="w-5 h-5 mr-2" data-i18n/>
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>

        {/* Bottom Summary */}
        <div className="border-t p-6 bg-card shrink-0">
          <div className="space-y-4">
            <Card className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span data-i18n>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span data-i18n>Tax (8.25%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-[24px]">
                  <span data-i18n>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </Card>

            <div className="flex gap-4">
              <Button
                variant="outline"
                size="lg"
                className="h-14 flex-1 gap-2"
                onClick={onClose}
              >
                <Plus className="w-5 h-5" data-i18n/>
                Add More Items
              </Button>
              <Button
                size="lg"
                className="h-14 flex-1 text-[18px]"
                onClick={onCheckout} data-i18n
              >
                Checkout • ${total.toFixed(2)}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
