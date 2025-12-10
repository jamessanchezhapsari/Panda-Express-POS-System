/**
 * @fileoverview Order details dialog component for viewing full order information.
 * Displays combos, items, payment, and provides action buttons.
 * @module components/manager/OrderDetailsDialog
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import {
  Package,
  Clock,
  User,
  DollarSign,
  Edit2,
  XCircle,
  RefreshCw,
  AlertCircle,
  Trash2,
  Undo,
} from "lucide-react";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { toast } from "sonner";

/**
 * Item within a combo order.
 * @interface OrderItem
 */
interface OrderItem {
  /** Combo-item association ID. */
  combo_item_id: number;
  /** Menu item ID. */
  menu_item_id: number;
  /** Display name. */
  name: string;
  /** Item price. */
  price: number;
  /** Item category type. */
  type: string;
}

/**
 * Standalone item not part of a combo.
 * @interface StandaloneItem
 */
interface StandaloneItem {
  /** Order-item association ID. */
  order_item_id: number;
  /** Menu item ID. */
  menu_item_id: number;
  /** Display name. */
  name: string;
  /** Item price. */
  price: number;
  /** Item category type. */
  type: string;
  /** Quantity ordered. */
  quantity: number;
}

/**
 * Combo meal within an order.
 * @interface OrderCombo
 */
interface OrderCombo {
  /** Unique combo instance ID. */
  combo_id: number;
  /** Type of combo (Bowl, Plate, etc.). */
  combo_type_id: number;
  /** Display name of the combo. */
  combo_name: string;
  /** Total price of the combo. */
  combo_price: number;
  /** Items within this combo. */
  items: OrderItem[];
}

/**
 * Full order details for the dialog.
 * @interface OrderDetails
 */
interface OrderDetails {
  /** Order ID. */
  id: number;
  /** Employee who created the order. */
  employee_id: number;
  /** Customer ID if logged in. */
  customer_id: number | null;
  /** Customer name if provided. */
  customer_name: string | null;
  /** Order type code. */
  order_type: number;
  /** Total price as string. */
  total_price: string;
  /** Current order status. */
  order_status: string;
  /** ISO timestamp of order. */
  order_timestamp: string;
  /** Combo meals in the order. */
  combos: OrderCombo[];
  /** Standalone items in the order. */
  items?: StandaloneItem[];
  /** Payment information. */
  payment: {
    /** Payment ID. */
    id: number;
    /** Payment method. */
    payment_type: string;
    /** Payment amount. */
    amount: string;
  } | null;
}

/**
 * Props for the OrderDetailsDialog component.
 * @interface OrderDetailsDialogProps
 */
interface OrderDetailsDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to close the dialog. */
  onClose: () => void;
  /** ID of the order to display. */
  orderId: string | null;
  /** Handler for cancel/refund action. */
  onCancelRefund: (orderId: string, total: number, status: string) => void;
  /** Handler for edit action. */
  onEdit: (orderId: string) => void;
  /** Handler for delete action. */
  onDelete: (orderId: string) => void;
  /** User role for permission checks. */
  userRole?: "admin" | "manager" | "cashier";
  /** Handler to refresh the order list after undo. */
  onRefresh?: () => Promise<void>;
}

/**
 * Dialog component for viewing detailed order information.
 * Fetches and displays order combos, items, payment, and status.
 * Provides action buttons for editing, canceling, refunding, and deleting.
 *
 * @param {OrderDetailsDialogProps} props - Component props.
 * @returns {JSX.Element} The order details dialog.
 */
export function OrderDetailsDialog({
  open,
  onClose,
  orderId,
  onCancelRefund,
  onEdit,
  onDelete,
  userRole,
  onRefresh,
}: OrderDetailsDialogProps) {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);

  useEffect(() => {
    if (open && orderId) {
      fetchOrderDetails();
    } else {
      setOrderDetails(null);
      setError(null);
    }
  }, [open, orderId]);

  const fetchOrderDetails = async () => {
    if (!orderId) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await authFetch(API_ENDPOINTS.ORDER.DETAILS(orderId), {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Failed to fetch order details");
      }

      const data = await response.json();
      setOrderDetails(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load order details");
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "in progress":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "refunded":
      case "partially refunded":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    }
  };

  const getOrderTypeLabel = (type: number) => {
    switch (type) {
      case 1:
        return "Dine-In";
      case 2:
      default:
        return "To-Go";
    }
  };

  const handleUndoComplete = async () => {
    if (!orderId || !orderDetails) return;

    setIsUndoing(true);
    try {
      const url = API_ENDPOINTS.ORDER.STATUS(orderId);
      console.log("Undo Complete - Order ID:", orderId);
      console.log("Undo Complete - URL:", url);

      const res = await authFetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "In Progress" })
      });

      if (!res.ok) {
        let body: any;
        try { body = await res.json(); } catch { body = await res.text(); }
        console.error("Undo Complete failed:", { status: res.status, statusText: res.statusText, body });
        throw new Error(`Status update failed: ${res.status} ${res.statusText} - ${JSON.stringify(body)}`);
      }

      toast.success(`Order #${orderId} has been marked as "In Progress"`);

      // Refresh order details
      await fetchOrderDetails();

      // Refresh the order list
      if (onRefresh) {
        await onRefresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to undo order completion");
    } finally {
      setIsUndoing(false);
    }
  };

  const statusLower = orderDetails?.order_status?.toLowerCase();
  const canEdit = statusLower === "in progress";
  const canCancelRefund = statusLower === "in progress" || statusLower === "completed";
  const canUndoComplete = statusLower === "completed" &&
    (!orderDetails?.customer_name || !orderDetails.customer_name.match(/^Employee/));
  const isManager = userRole === "manager" || userRole === "admin";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              <DialogTitle>Order #{orderId}</DialogTitle>
            </div>
            {orderDetails && (
              <Badge className={getStatusColor(orderDetails.order_status)}>
                {orderDetails.order_status}
              </Badge>
            )}
          </div>
          <DialogDescription>
            View order details and manage order status
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <AlertCircle className="w-12 h-12 text-destructive" />
            <p className="text-destructive">{error}</p>
            <Button variant="outline" onClick={fetchOrderDetails}>
              Try Again
            </Button>
          </div>
        ) : orderDetails ? (
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-6 pr-4">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Order Time</p>
                    <p className="font-medium">
                      {new Date(orderDetails.order_timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Customer</p>
                    <p className="font-medium">
                      {orderDetails.customer_name
                      ? orderDetails.customer_name
                      : orderDetails.employee_id
                        ? `Employee #${orderDetails.employee_id}`
                        : "Guest"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Order Type</p>
                    <p className="font-medium">{getOrderTypeLabel(orderDetails.order_type)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Payment</p>
                    <p className="font-medium capitalize">
                      {orderDetails.payment?.payment_type || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Order Items */}
              <div>
                <h4 className="font-semibold mb-3">Order Items</h4>
                <div className="space-y-4">
                  {orderDetails.combos.map((combo) => (
                    <div
                      key={combo.combo_id}
                      className="border rounded-lg p-4 space-y-2"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{combo.combo_name}</span>
                        <span className="text-muted-foreground">
                          ${combo.combo_price.toFixed(2)}
                        </span>
                      </div>
                      <div className="pl-4 space-y-1">
                        {combo.items.map((item, idx) => (
                          <div
                            key={`${item.combo_item_id}-${idx}`}
                            className="flex justify-between text-sm"
                          >
                            <span className="text-muted-foreground">
                              • {item.name}
                              <span className="ml-2 text-xs capitalize opacity-60">
                                ({item.type})
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Standalone Items */}
                  {orderDetails.items && orderDetails.items.length > 0 && (
                    <div className="border rounded-lg p-4 space-y-2">
                      <div className="font-medium">Individual Items</div>
                      <div className="pl-4 space-y-1">
                        {orderDetails.items.map((item) => (
                          <div
                            key={item.order_item_id}
                            className="flex justify-between text-sm"
                          >
                            <span className="text-muted-foreground">
                              • {item.quantity > 1 ? `${item.quantity}x ` : ""}{item.name}
                              <span className="ml-2 text-xs capitalize opacity-60">
                                ({item.type})
                              </span>
                            </span>
                            <span className="text-muted-foreground">
                              ${(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Total */}
              <div className="flex justify-between items-center text-lg font-semibold">
                <span>Total</span>
                <span>${parseFloat(orderDetails.total_price).toFixed(2)}</span>
              </div>
            </div>
          </ScrollArea>
        ) : null}

        {orderDetails && (
          <DialogFooter className="flex-col sm:flex-row gap-2">
            {canEdit && (
              <Button
                variant="outline"
                onClick={() => onEdit(String(orderDetails.id))}
                className="gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Edit Order
              </Button>
            )}
            {canUndoComplete && (
              <Button
                variant="outline"
                onClick={handleUndoComplete}
                disabled={isUndoing}
                className="gap-2 text-white bg-[#c72208ff] hover:bg-[#a01d07ff] hover:text-white"
              >
                <Undo className="w-4 h-4" />
                {isUndoing ? "Undoing..." : "Undo Complete"}
              </Button>
            )}
            {isManager && canCancelRefund && (
              <Button
                variant="outline"
                onClick={() => onCancelRefund(
                  String(orderDetails.id),
                  parseFloat(orderDetails.total_price),
                  orderDetails.order_status
                )}
                className="gap-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
              >
                <XCircle className="w-4 h-4" />
                {orderDetails.order_status === "In Progress" ? "Cancel & Refund" : "Process Refund"}
              </Button>
            )}
            {isManager && (
              <Button
                variant="outline"
                onClick={() => {
                  onDelete(String(orderDetails.id));
                  onClose();
                }}
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            )}
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
