import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { CheckCircle, Printer, UtensilsCrossed, ShoppingBag } from "lucide-react";

interface OrderConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  orderType?: "dine-in" | "to-go";
  onPrintReceipt?: () => void;
}

export function OrderConfirmationDialog({ open, onClose, orderNumber, orderType, onPrintReceipt }: OrderConfirmationDialogProps) {
  const handlePrint = () => {
    if (onPrintReceipt) {
      onPrintReceipt();
    } else {
      // Default print behavior - open print dialog
      window.print();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <DialogTitle className="text-2xl">Order Complete!</DialogTitle>
          <DialogDescription className="text-lg">
            Order {orderNumber} has been successfully processed.
          </DialogDescription>
        </DialogHeader>

        {orderType && (
          <div className="flex items-center justify-center gap-2 py-2">
            {orderType === "dine-in" ? (
              <>
                <UtensilsCrossed className="w-5 h-5 text-blue-600" />
                <span className="text-base font-medium text-blue-600">Dine In</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-5 h-5 text-orange-600" />
                <span className="text-base font-medium text-orange-600">To Go</span>
              </>
            )}
          </div>
        )}

        <div className="py-4">
          <p className="text-center text-muted-foreground">
            Would you like to print a receipt for the customer?
          </p>
        </div>

        <DialogFooter className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            No Thanks
          </Button>
          <Button onClick={handlePrint} className="flex-1">
            <Printer className="w-4 h-4 mr-2" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
