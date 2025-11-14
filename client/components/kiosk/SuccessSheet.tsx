import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Check, Clock } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";

interface SuccessSheetProps {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  estimatedTime: number;
  customerName?: string;
  pointsEarned?: number;
}

export function SuccessSheet({ open, onClose, orderNumber, estimatedTime, customerName, pointsEarned }: SuccessSheetProps) {
  return (
    <Sheet open={open} onOpenChange={() => {}}>
      <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col pointer-events-none">
        <SheetTitle className="sr-only" data-i18n>Order Confirmed</SheetTitle>
        <SheetDescription className="sr-only" data-i18n>
          Your order #{orderNumber} has been confirmed and will be ready in {estimatedTime} minutes
        </SheetDescription>
        <div className="border-b p-6">
          <div className="flex items-center justify-center">
            <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-xl w-full text-center">
            {/* Success Icon */}
            <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="w-16 h-16 text-green-600" />
            </div>

            <h2 className="mb-4" data-i18n>Order Confirmed!</h2>
            {customerName && pointsEarned !== undefined ? (
              <p className="text-muted-foreground text-[20px] mb-8" data-i18n>
                Thank you, <span className="font-bold text-foreground" >{customerName}</span>! You earned <span className="font-bold text-green-600">{pointsEarned}</span> points!
              </p>
            ) : (
              <p className="text-muted-foreground text-[20px] mb-8" data-i18n>
                Thank you for your order. You could have earned <span className="font-bold text-green-600">{pointsEarned || 0}</span> points by signing in!
              </p>
            )}

            {/* Order Number Card */}
            <Card className="p-8 mb-8">
              <div className="space-y-6">
                <div>
                  <p className="text-muted-foreground mb-2" data-i18n>Order Number</p>
                  <h1 className="text-[56px] tracking-wider">#{orderNumber}</h1>
                </div>

                <div className="flex items-center justify-center gap-3 text-[20px]">
                  <Clock className="w-6 h-6 text-muted-foreground" />
                  <span data-i18n>Estimated time: {estimatedTime} minutes</span>
                </div>

                {/* QR Code Placeholder */}
                <div className="pt-6">
                  <p className="text-muted-foreground mb-4" data-i18n>Scan for order status</p>
                  <div className="w-48 h-48 mx-auto bg-muted rounded-lg flex items-center justify-center">
                    <svg className="w-40 h-40" viewBox="0 0 100 100">
                      <rect x="0" y="0" width="100" height="100" fill="white" />
                      <rect x="5" y="5" width="20" height="20" fill="black" />
                      <rect x="35" y="5" width="10" height="10" fill="black" />
                      <rect x="55" y="5" width="10" height="10" fill="black" />
                      <rect x="75" y="5" width="20" height="20" fill="black" />
                      <rect x="5" y="35" width="10" height="10" fill="black" />
                      <rect x="45" y="35" width="10" height="10" fill="black" />
                      <rect x="85" y="35" width="10" height="10" fill="black" />
                      <rect x="5" y="55" width="10" height="10" fill="black" />
                      <rect x="25" y="55" width="10" height="10" fill="black" />
                      <rect x="65" y="55" width="10" height="10" fill="black" />
                      <rect x="5" y="75" width="20" height="20" fill="black" />
                      <rect x="35" y="85" width="10" height="10" fill="black" />
                      <rect x="55" y="85" width="10" height="10" fill="black" />
                      <rect x="75" y="75" width="20" height="20" fill="black" />
                    </svg>
                  </div>
                </div>
              </div>
            </Card>

            {/* Pickup Instructions */}
            <Card className="p-6 bg-muted border-0 mb-8">
              <h4 className="mb-2" data-i18n>Pickup Instructions</h4>
              <p className="text-muted-foreground" data-i18n>
                Please wait for your order number to be called. 
                Pick up your order at the counter when ready.
              </p>
            </Card>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

