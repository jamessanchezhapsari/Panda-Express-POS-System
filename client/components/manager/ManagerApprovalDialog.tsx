/**
 * @fileoverview Manager approval dialog for authorized actions.
 * Requires manager ID verification before proceeding.
 * @module components/manager/ManagerApprovalDialog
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
import { AlertTriangle, ShieldCheck } from "lucide-react";

/**
 * Props for the ManagerApprovalDialog component.
 * @interface ManagerApprovalDialogProps
 */
interface ManagerApprovalDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to close the dialog. */
  onClose: () => void;
  /** Handler called when action is approved. */
  onApprove: (managerId: number, reason: string) => void;
  /** Title displayed in the dialog header. */
  title: string;
  /** Description text explaining the action. */
  description: string;
  /** Label for the approve button. */
  actionLabel?: string;
  /** Whether approval is being processed. */
  isLoading?: boolean;
}

/**
 * Dialog for manager authorization of sensitive actions.
 * Validates manager ID before allowing the action to proceed.
 *
 * @param {ManagerApprovalDialogProps} props - Component props.
 * @returns {JSX.Element} The manager approval dialog.
 */
export function ManagerApprovalDialog({
  open,
  onClose,
  onApprove,
  title,
  description,
  actionLabel = "Approve",
  isLoading = false,
}: ManagerApprovalDialogProps) {
  const [managerId, setManagerId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const id = parseInt(managerId);
    if (isNaN(id) || id <= 0) {
      setError("Please enter a valid Manager ID");
      return;
    }

    onApprove(id, reason);
  };

  const handleClose = () => {
    setManagerId("");
    setReason("");
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-orange-500" />
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-sm text-amber-800 dark:text-amber-200">
              This action requires manager approval. Please enter your manager credentials to proceed.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="managerId">Manager ID</Label>
            <Input
              id="managerId"
              type="number"
              placeholder="Enter your Manager ID"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason (Optional)</Label>
            <Textarea
              id="reason"
              placeholder="Enter reason for this action..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="bg-destructive/15 text-destructive text-sm px-3 py-2 rounded-md">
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
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Processing..." : actionLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
