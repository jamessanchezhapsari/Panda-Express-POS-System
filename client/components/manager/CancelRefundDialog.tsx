/**
 * @fileoverview Cancel and refund dialog for order management.
 * Handles full and partial refunds with manager approval.
 * @module components/manager/CancelRefundDialog
 */

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { XCircle, AlertTriangle } from "lucide-react";

/**
 * Props for the CancelRefundDialog component.
 * @interface CancelRefundDialogProps
 */
interface CancelRefundDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to close the dialog. */
  onClose: () => void;
  /** Handler called when refund is confirmed. */
  onCancelRefund: (
    managerId: number,
    refundType: "full" | "partial",
    amount: number,
    reason: string,
    restoreInventory: boolean
  ) => void;
  /** ID of the order being refunded. */
  orderId: string;
  /** Total amount of the order. */
  orderTotal: number;
  /** Current status of the order. */
  orderStatus: string;
  /** Whether refund is being processed. */
  isLoading?: boolean;
}

/**
 * Dialog for canceling orders and processing refunds.
 * Supports full and partial refunds with optional inventory restoration.
 * Requires manager approval via manager ID.
 *
 * @param {CancelRefundDialogProps} props - Component props.
 * @returns {JSX.Element} The cancel/refund dialog.
 */
export function CancelRefundDialog({
  open,
  onClose,
  onCancelRefund,
  orderId,
  orderTotal,
  orderStatus,
  isLoading = false,
}: CancelRefundDialogProps) {
  const [managerId, setManagerId] = useState("");
  const [refundType, setRefundType] = useState<"full" | "partial">("full");
  const [refundAmount, setRefundAmount] = useState("");
  const [reason, setReason] = useState("");
  const [restoreInventory, setRestoreInventory] = useState(orderStatus === "In Progress");
  const [error, setError] = useState<string | null>(null);

  // Determine if this is a cancel+refund (in progress) or just refund (completed)
  const isInProgress = orderStatus === "In Progress";
  const dialogTitle = isInProgress ? "Cancel & Refund Order" : "Process Refund";
  const dialogDescription = isInProgress
    ? `Cancel Order #${orderId} and process a refund`
    : `Process a refund for Order #${orderId}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const id = parseInt(managerId);
    if (isNaN(id) || id <= 0) {
      setError("Please enter a valid Manager ID");
      return;
    }

    let amount = orderTotal;
    if (refundType === "partial") {
      amount = parseFloat(refundAmount);
      if (isNaN(amount) || amount <= 0) {
        setError("Please enter a valid refund amount");
        return;
      }
      if (amount > orderTotal) {
        setError("Refund amount cannot exceed order total");
        return;
      }
    }

    onCancelRefund(id, refundType, amount, reason, restoreInventory);
  };

  const handleClose = () => {
    setManagerId("");
    setRefundType("full");
    setRefundAmount("");
    setReason("");
    setRestoreInventory(orderStatus === "In Progress");
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-orange-600" />
            <DialogTitle>{dialogTitle}</DialogTitle>
          </div>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md p-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-blue-800 dark:text-blue-200">
                Order Total:
              </span>
              <span className="font-semibold text-blue-900 dark:text-blue-100">
                ${orderTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Refund Amount</Label>
            <RadioGroup
              value={refundType}
              onValueChange={(v) => setRefundType(v as "full" | "partial")}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="full" id="full" />
                <Label htmlFor="full" className="font-normal cursor-pointer">
                  Full Refund (${orderTotal.toFixed(2)})
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="partial" id="partial" />
                <Label htmlFor="partial" className="font-normal cursor-pointer">
                  Partial Refund
                </Label>
              </div>
            </RadioGroup>
          </div>

          {refundType === "partial" && (
            <div className="space-y-2">
              <Label htmlFor="refundAmount">Refund Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  $
                </span>
                <Input
                  id="refundAmount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={orderTotal}
                  placeholder="0.00"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="pl-7"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {isInProgress && (
            <div className="flex items-center space-x-2 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md p-3">
              <Checkbox
                id="restoreInventory"
                checked={restoreInventory}
                onCheckedChange={(checked) =>
                  setRestoreInventory(checked === true)
                }
                disabled={isLoading}
              />
              <Label
                htmlFor="restoreInventory"
                className="font-normal cursor-pointer text-amber-800 dark:text-amber-200"
              >
                Restore inventory (recommended for cancelled orders)
              </Label>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="managerId">Manager ID (Required)</Label>
            <Input
              id="managerId"
              type="number"
              placeholder="Enter Manager ID for approval"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              placeholder="Enter reason for cancellation/refund..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="bg-destructive/15 text-destructive text-sm px-3 py-2 rounded-md flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {isLoading
                ? "Processing..."
                : isInProgress
                ? `Cancel & Refund $${refundType === "full" ? orderTotal.toFixed(2) : refundAmount || "0.00"}`
                : `Refund $${refundType === "full" ? orderTotal.toFixed(2) : refundAmount || "0.00"}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
