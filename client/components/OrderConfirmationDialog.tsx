import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { CheckCircle, Printer } from "lucide-react";

interface OrderConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  onPrintReceipt?: () => void;
}

export function OrderConfirmationDialog({ open, onClose, orderNumber, onPrintReceipt }: OrderConfirmationDialogProps) {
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
