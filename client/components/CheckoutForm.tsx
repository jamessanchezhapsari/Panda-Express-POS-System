/**
 * @fileoverview Checkout dialog for cashier flow.
 * Captures customer contact, order type, payment, and notes.
 * @module components/CheckoutForm
 */

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { Product } from "./ProductCard";
import { CreditCard, Banknote, Smartphone, Check, Loader2, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { ComboSelection } from "./ComboBuilder";
import { useLanguage } from "../contexts/LanguageContext";
import { translatePage } from "../utils/translate";

/**
 * Item included in the checkout form summary.
 */
interface CartItem {
  /** Product being purchased. */
  product: Product;
  /** Quantity of the product. */
  quantity: number;
  /** Optional combo selections chosen for the item. */
  comboSelections?: ComboSelection;
}

/**
 * Props consumed by the CheckoutForm component.
 */
interface CheckoutFormProps {
  /** Whether the dialog is currently open. */
  open: boolean;
  /** Callback to dismiss the form. */
  onClose: () => void;
  /** Items being purchased in the order. */
  items: CartItem[];
  /** Handler invoked when payment is confirmed. */
  onConfirm: (orderDetails: OrderDetails) => void;
  /** Indicates that the parent component is processing payment. */
  processing?: boolean;
}

/**
 * Customer-provided details captured during checkout.
 */
export interface OrderDetails {
  /** Name of the customer for the order. */
  name: string;
  /** Contact email for receipts and follow-up. */
  email: string;
  /** Customer phone number. */
  phone: string;
  /** Delivery address if applicable. */
  address: string;
  /** Chosen delivery method such as pickup or delivery. */
  deliveryMethod: string;
  /** Additional notes provided at checkout. */
  notes: string;
  /** Payment method selected by the customer. */
  paymentMethod?: string;
  /** Amount tendered when paying with cash. */
  amountTendered?: number;
  /** Whether the order is dine-in or to-go. */
  orderType?: "dine-in" | "to-go";
}

/**
 * Checkout dialog for cashier-assisted orders.
 * Summarizes items, collects order metadata, and submits payment details.
 *
 * @param {CheckoutFormProps} props - Component props.
 * @returns {JSX.Element} The checkout dialog UI.
 */
export function CheckoutForm({ open, onClose, items, onConfirm, processing = false }: CheckoutFormProps) {
  const [orderType, setOrderType] = useState<"dine-in" | "to-go" | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [amountTendered, setAmountTendered] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tenderedAmount = parseFloat(amountTendered) || 0;
  const changeDue = tenderedAmount - totalPrice;

  const handleClose = () => {
    setOrderType(null);
    setPaymentMethod("");
    setAmountTendered("");
    setNotes("");
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (processing) return;

    // For cash, validate that enough money was tendered
    if (paymentMethod === "cash" && tenderedAmount < totalPrice) {
      return;
    }

    onConfirm({
      name: "POS Order",
      email: "",
      phone: "",
      address: "",
      deliveryMethod: "in-store",
      notes: notes,
      paymentMethod: paymentMethod,
      amountTendered: paymentMethod === "cash" ? tenderedAmount : totalPrice,
      orderType: orderType!
    });

    // Don't close the dialog here - let the parent handle it after processing
  };

  const canComplete = orderType !== null && paymentMethod !== "" && (paymentMethod !== "cash" || tenderedAmount >= totalPrice);

  const { currentLang } = useLanguage();

  useEffect(() => {
    if (open) {
      try {
        translatePage(currentLang);
      } catch (err) {
        // ignore
      }
    }
  }, [open, currentLang]);

  const getItemDescription = (item: CartItem) => {
    if (!item.comboSelections) {
      return null;
    }

    const parts: string[] = [];
    // Handle multiple sides (or fallback to single side for backwards compatibility)
    const sidesToAdd = item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : []);
    sidesToAdd.forEach(side => parts.push(side.name));

    if (item.comboSelections.entrees.length > 0) {
      const entreeCounts = new Map<string, number>();
      item.comboSelections.entrees.forEach(entree => {
        entreeCounts.set(entree.name, (entreeCounts.get(entree.name) || 0) + 1);
      });

      entreeCounts.forEach((count, name) => {
        parts.push(count > 1 ? `${name} (${count})` : name);
      });
    }

    return parts.length > 0 ? parts.join(", ") : null;
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-full max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl" data-i18n>Payment</DialogTitle>
          <DialogDescription className="text-base" data-i18n>
            Select payment method and complete transaction
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[calc(90vh-280px)] max-h-[600px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 pr-4">
            {/* Left Column - Order Summary */}
            <div className="space-y-4">
              <h3 className="text-lg" data-i18n>Order Summary</h3>
              <div className="border rounded-lg p-4 max-h-[300px] overflow-y-auto">
                <div className="space-y-3">
                  {items.map((item, index) => {
                    const description = getItemDescription(item);
                    return (
                      <div key={`${item.product.id}-${index}`} className="space-y-1">
                        <div className="flex justify-between">
                          <span>
                            {item.product.name} x {item.quantity}
                          </span>
                          <span>${(item.product.price * item.quantity).toFixed(2)}</span>
                        </div>
                        {description && (
                          <p className="text-sm text-muted-foreground pl-4">
                            {description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="space-y-2 bg-muted p-4 rounded-lg">
                <div className="flex justify-between text-lg">
                  <span data-i18n>Subtotal</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg">
                  <span data-i18n>Tax (8.25%)</span>
                  <span>${(totalPrice * 0.0825).toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-2xl">
                  <span data-i18n>Total</span>
                  <span>${(totalPrice * 1.0825).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Right Column - Order Type & Payment */}
            <div className="space-y-6">
            {/* Order Type Selection */}
            <div>
              <h3 className="text-lg mb-4" data-i18n>Order Type</h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType("dine-in")}
                  className={`relative border-2 rounded-lg p-6 transition-all min-h-[80px] flex items-center gap-4 ${
                    orderType === "dine-in" ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  {orderType === "dine-in" && (
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                  <UtensilsCrossed className="w-8 h-8" />
                  <div className="text-left">
                    <p className="text-lg" data-i18n>Dine In</p>
                    <p className="text-sm text-muted-foreground" data-i18n>Eat in restaurant</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType("to-go")}
                  className={`relative border-2 rounded-lg p-6 transition-all min-h-[80px] flex items-center gap-4 ${
                    orderType === "to-go" ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  {orderType === "to-go" && (
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                  <ShoppingBag className="w-8 h-8" />
                  <div className="text-left">
                    <p className="text-lg" data-i18n>To Go</p>
                    <p className="text-sm text-muted-foreground" data-i18n>Take out</p>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg mb-4" data-i18n>Payment Method</h3>
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={`relative border-2 rounded-lg p-6 transition-all min-h-[80px] flex items-center gap-4 ${
                    paymentMethod === "cash" ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  {paymentMethod === "cash" && (
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                  <Banknote className="w-8 h-8" />
                  <div className="text-left">
                    <p className="text-lg" data-i18n>Cash</p>
                    <p className="text-sm text-muted-foreground" data-i18n>Cash payment</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={`relative border-2 rounded-lg p-6 transition-all min-h-[80px] flex items-center gap-4 ${
                    paymentMethod === "card" ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  {paymentMethod === "card" && (
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                  <CreditCard className="w-8 h-8" />
                  <div className="text-left">
                    <p className="text-lg" data-i18n>Card</p>
                    <p className="text-sm text-muted-foreground" data-i18n>Credit or Debit</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("mobile")}
                  className={`relative border-2 rounded-lg p-6 transition-all min-h-[80px] flex items-center gap-4 ${
                    paymentMethod === "mobile" ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  {paymentMethod === "mobile" && (
                    <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                      <Check className="w-5 h-5" />
                    </div>
                  )}
                  <Smartphone className="w-8 h-8" />
                  <div className="text-left">
                    <p className="text-lg" data-i18n>Mobile Payment</p>
                    <p className="text-sm text-muted-foreground" data-i18n>Apple Pay, Google Pay</p>
                  </div>
                </button>
              </div>
            </div>

            {paymentMethod === "cash" && (
              <div className="space-y-4 border rounded-lg p-4 bg-muted/50">
                <div>
                  <Label htmlFor="amountTendered" className="text-base" data-i18n>Amount Tendered</Label>
                  <Input
                    id="amountTendered"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={amountTendered}
                    onChange={(e) => setAmountTendered(e.target.value)}
                    className="h-14 text-lg mt-2"
                    autoFocus
                  />
                </div>
                {amountTendered && (
                  <div className={`p-4 rounded-lg ${changeDue >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                    <p className="text-sm text-muted-foreground" data-i18n>Change Due</p>
                    <p className={`text-2xl ${changeDue >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                      ${Math.max(0, changeDue).toFixed(2)}
                    </p>
                    {changeDue < 0 && (
                        <p className="text-sm text-red-600 mt-1" data-i18n>
                        Insufficient amount (need ${Math.abs(changeDue).toFixed(2)} more)
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

              <div>
                <Label htmlFor="notes" className="text-base" data-i18n>Order Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Special requests, allergies, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-2 min-h-[80px]"
                />
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t pt-4">
          <div className="flex gap-3 w-full">
            <Button variant="outline" onClick={handleClose} className="h-14 px-8 text-base flex-1">
              <span data-i18n>Cancel</span>
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canComplete || processing}
              className="h-14 px-8 text-base flex-1"
            >
              {processing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  <span data-i18n>Processing Order...</span>
                </>
              ) : (
                <span data-i18n>Complete Payment</span>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
