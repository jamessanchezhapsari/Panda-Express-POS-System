import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { CreditCard, Smartphone, Gift } from "lucide-react";
import { CartItem } from "../../types";

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onComplete: (paymentMethod: string, tip: number, email?: string) => void;
}

const paymentMethods = [
  { id: "card", name: "Credit/Debit Card", icon: CreditCard },
  { id: "mobile", name: "Mobile Pay", icon: Smartphone },
  { id: "gift", name: "Gift Card", icon: Gift }
];

const tipOptions = [
  { label: "No Tip", value: 0 },
  { label: "10%", value: 0.10 },
  { label: "15%", value: 0.15 },
  { label: "20%", value: 0.20 }
];

export function CheckoutSheet({ open, onClose, cart, onComplete }: CheckoutSheetProps) {
  const [selectedPayment, setSelectedPayment] = useState<string>("card");
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [email, setEmail] = useState("");

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.0825;
  const tipAmount = subtotal * selectedTip;
  const total = subtotal + tax + tipAmount;

  const handleComplete = () => {
    onComplete(selectedPayment, tipAmount, email || undefined);
    // Reset state
    setSelectedPayment("card");
    setSelectedTip(0);
    setEmail("");
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col">
        <SheetHeader className="border-b p-6 shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle data-i18n>Checkout</SheetTitle>
            <Button variant="ghost" size="lg" onClick={onClose} className="h-12" data-i18n>
              Back
            </Button>
          </div>
          <SheetDescription className="sr-only" data-i18n>
            Complete your order by selecting payment method and adding tip
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-8">
            {/* Payment Method */}
            <div>
              <h3 className="mb-4" data-i18n>Select Payment Method</h3>
              <div className="grid grid-cols-3 gap-4">
                {paymentMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <Card
                      key={method.id}
                      className={`cursor-pointer transition-all p-6 ${
                        selectedPayment === method.id
                          ? "border-2 border-primary shadow-lg"
                          : "border-2 border-transparent hover:border-muted"
                      }`}
                      onClick={() => setSelectedPayment(method.id)}
                    >
                      <div className="text-center">
                        <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
                          selectedPayment === method.id ? "bg-primary" : "bg-muted"
                        }`}>
                          <Icon className={`w-8 h-8 ${
                            selectedPayment === method.id ? "text-primary-foreground" : "text-foreground"
                          }`} />
                        </div>
                        <h4 className="text-[16px]" data-i18n>{method.name}</h4>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Tip Selection */}
            <div>
              <h3 className="mb-4" data-i18n>Add a Tip?</h3>
              <div className="grid grid-cols-4 gap-4">
                {tipOptions.map((option) => (
                  <Button
                    key={option.value}
                    variant={selectedTip === option.value ? "default" : "outline"}
                    size="lg"
                    className="h-16 text-[18px]"
                    onClick={() => setSelectedTip(option.value)} data-i18n
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              {selectedTip > 0 && (
                <p className="text-muted-foreground text-center mt-3" data-i18n>
                  Tip amount: ${tipAmount.toFixed(2)}
                </p>
              )}
            </div>

            {/* Email Receipt (Optional) */}
            <div>
              <h3 className="mb-4" data-i18n>Email Receipt (Optional)</h3>
              <Card className="p-6">
                <div className="space-y-2">
                  <Label htmlFor="email" data-i18n>Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-14 text-[18px]"
                  />
                </div>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <h3 className="mb-4" data-i18n>Order Summary</h3>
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
                  {tipAmount > 0 && (
                    <div className="flex items-center justify-between">
                      <span data-i18n>Tip ({(selectedTip * 100).toFixed(0)}%)</span>
                      <span>${tipAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex items-center justify-between text-[24px]">
                    <span data-i18n>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </ScrollArea>

        {/* Bottom Action Bar */}
        <div className="border-t p-6 bg-card shrink-0">
          <Button 
            size="lg"
            className="w-full h-16 text-[20px]"
            onClick={handleComplete} data-i18n
          >
            Pay ${total.toFixed(2)}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

