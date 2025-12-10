/**
 * @fileoverview Order confirmation dialog for completed orders.
 * Shows success message with order number and print option.
 * @module components/OrderConfirmationDialog
 */

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { CheckCircle, Printer, UtensilsCrossed, ShoppingBag } from "lucide-react";

/**
 * Props for the OrderConfirmationDialog component.
 * @interface OrderConfirmationDialogProps
 */
interface OrderConfirmationDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to close the dialog. */
  onClose: () => void;
  /** Order number to display. */
  orderNumber: string;
  /** Type of order for display. */
  orderType?: "dine-in" | "to-go";
  /** Optional custom print handler. */
  onPrintReceipt?: () => void;
}

/**
 * Order confirmation dialog showing success message.
 * Displays order number and provides print receipt option.
 *
 * @param {OrderConfirmationDialogProps} props - Component props.
 * @returns {JSX.Element} The confirmation dialog.
 */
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
