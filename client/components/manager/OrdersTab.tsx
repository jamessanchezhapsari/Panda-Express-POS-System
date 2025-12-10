/**
 * @fileoverview Orders management tab for the manager dashboard.
 * Provides order search, filtering, viewing, cancellation, and refund functionality.
 * @module components/manager/OrdersTab
 */

import { useState } from "react";
import { RefreshCw, Eye, XCircle, DollarSign, Search, X, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Order } from "./types";
import { OrderDetailsDialog } from "./OrderDetailsDialog";
import { CancelRefundDialog } from "./CancelRefundDialog";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { toast } from "sonner";

/**
 * Props for the OrdersTab component.
 * @interface OrdersTabProps
 */
interface OrdersTabProps {
  recentOrders: Order[];
  isLoading: boolean;
  onFetchRecentOrders: () => Promise<void>;
  userRole?: "admin" | "manager" | "cashier";
  onEditOrder?: (orderId: string) => void;
}

/**
 * Orders management tab component for the manager dashboard.
 * Provides:
 * - Order search by ID, date range, and status
 * - Order history table with pagination
 * - Order details viewing
 * - Order cancellation with manager approval
 * - Order refund processing (full and partial)
 * - Order deletion (admin/manager only)
 * - Edit order capability for in-progress orders
 *
 * @param {OrdersTabProps} props - Component props.
 * @returns {JSX.Element} The orders management tab.
 */
export function OrdersTab({
  recentOrders,
  isLoading,
  onFetchRecentOrders,
  userRole,
  onEditOrder,
}: OrdersTabProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderDetailsOpen, setOrderDetailsOpen] = useState(false);
  const [cancelRefundDialogOpen, setCancelRefundDialogOpen] = useState(false);
  const [orderToCancelRefund, setOrderToCancelRefund] = useState<{
    id: string;
    total: number;
    status: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);

  // Search state
  const [searchOrderId, setSearchOrderId] = useState("");
  const [searchDateFrom, setSearchDateFrom] = useState("");
  const [searchDateTo, setSearchDateTo] = useState("");
  const [searchStatus, setSearchStatus] = useState<string>("");
  const [searchResults, setSearchResults] = useState<Order[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchActive, setSearchActive] = useState(false);

  // Role-based permission check
  const isManager = userRole === "manager" || userRole === "admin";

  const handleSearch = async () => {
    // Validate at least one search criteria (status "all" doesn't count)
    const effectiveStatus = searchStatus && searchStatus !== "all" ? searchStatus : "";
    if (!searchOrderId && !searchDateFrom && !searchDateTo && !effectiveStatus) {
      toast.error("Please enter at least one search criteria");
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        API_ENDPOINTS.ORDER.SEARCH({
          order_id: searchOrderId || undefined,
          date_from: searchDateFrom || undefined,
          date_to: searchDateTo || undefined,
          status: effectiveStatus || undefined,
          limit: 100,
        }),
        { credentials: "include" }
      );

      if (!response.ok) {
        throw new Error("Failed to search orders");
      }

      const data = await response.json();

      // Transform the data to match the Order interface
      const transformedOrders: Order[] = data.map((order: any) => {
        let displayName = "Guest";
        if (order.customer_name) {
          displayName = order.customer_name;
        } else if (order.employee_id != null) {
          displayName = `Employee #${order.employee_id}`;
        }

        return {
          id: String(order.id),
          items: [],
          orderDetails: {
            name: displayName,
            email: "",
            phone: "",
            address: "",
            deliveryMethod: order.order_type === 1 ? "dine-in" : "to-go",
            notes: order.order_status || "",
          },
          timestamp: new Date(order.order_timestamp),
          total: parseFloat(order.total_price) || 0,
        };
      });

      setSearchResults(transformedOrders);
      setSearchActive(true);

      if (transformedOrders.length === 0) {
        toast.info("No orders found matching your criteria");
      } else {
        toast.success(`Found ${transformedOrders.length} order${transformedOrders.length > 1 ? "s" : ""}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to search orders");
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchOrderId("");
    setSearchDateFrom("");
    setSearchDateTo("");
    setSearchStatus("");
    setSearchResults(null);
    setSearchActive(false);
  };

  // Use search results if active, otherwise use recent orders
  const displayedOrders = searchActive && searchResults ? searchResults : recentOrders;

  const handleViewOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setOrderDetailsOpen(true);
  };

  const handleCancelRefund = (orderId: string, total: number, status: string) => {
    setOrderToCancelRefund({ id: orderId, total, status });
    setOrderDetailsOpen(false);
    setCancelRefundDialogOpen(true);
  };

  const handleEditOrder = (orderId: string) => {
    if (onEditOrder) {
      onEditOrder(orderId);
      setOrderDetailsOpen(false);
    } else {
      toast.info("To edit orders, please use the 'Edit Order' feature in Manager Dashboard's Orders tab.");
      setOrderDetailsOpen(false);
    }
  };

  const processCancelRefund = async (
    managerId: number,
    refundType: "full" | "partial",
    amount: number,
    reason: string,
    restoreInventory: boolean
  ) => {
    if (!orderToCancelRefund) return;

    setActionLoading(true);
    try {
      // Use the refund endpoint which now handles both cancel+refund and just refund
      const response = await authFetch(API_ENDPOINTS.ORDER.REFUND(orderToCancelRefund.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          manager_id: managerId,
          refund_type: refundType,
          refund_amount: amount,
          reason,
          restore_inventory: restoreInventory,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process cancel & refund");
      }

      const isInProgress = orderToCancelRefund.status === "In Progress";
      const actionText = isInProgress ? "cancelled & refunded" : "refunded";
      const refundText = refundType === "full" ? "Full" : "Partial";

      toast.success(
        `Order #${orderToCancelRefund.id} has been ${actionText}. ${refundText} refund of $${amount.toFixed(2)} processed.`
      );
      setCancelRefundDialogOpen(false);
      setOrderToCancelRefund(null);
      onFetchRecentOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process cancel & refund");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "In Progress":
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">In Progress</Badge>;
      case "Completed":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</Badge>;
      case "Cancelled":
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Cancelled</Badge>;
      case "Refunded":
        return <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">Refunded</Badge>;
      case "Partially Refunded":
        return <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">Partial Refund</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Can cancel & refund for In Progress orders, or just refund for Completed
  const canCancelRefund = (status: string) => status === "In Progress" || status === "Completed";

  const handleDeleteOrder = (orderId: string) => {
    setOrderToDelete(orderId);
    setDeleteDialogOpen(true);
  };

  const handleUndoComplete = async (orderID: string) => {

    const res = await fetch(API_ENDPOINTS.ORDER.STATUS(orderID), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "In Progress" })
      })

      if (!res.ok) {
        let body: any;
        try { body = await res.json(); } catch { body = await res.text(); }
        throw new Error(`Status update failed: ${res.status} ${res.statusText} - ${JSON.stringify(body)}`);
      }

      console.log("Order Undo:", orderID);

  }

  const processDeleteOrder = async () => {
    if (!orderToDelete) return;

    setActionLoading(true);
    try {
      const response = await authFetch(API_ENDPOINTS.ORDER.DELETE(orderToDelete), {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete order");
      }

      toast.success(`Order #${orderToDelete} has been permanently deleted.`);
      setDeleteDialogOpen(false);
      setOrderToDelete(null);
      onFetchRecentOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete order");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Section */}
      <div className="bg-muted/30 rounded-lg p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-muted-foreground" />
          <h4 className="font-medium">Search Orders</h4>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Label htmlFor="searchOrderId" className="text-sm">Order #</Label>
            <Input
              id="searchOrderId"
              type="number"
              placeholder="Enter order ID"
              value={searchOrderId}
              onChange={(e) => setSearchOrderId(e.target.value)}
              className="w-36 h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="searchDateFrom" className="text-sm">From Date</Label>
            <Input
              id="searchDateFrom"
              type="date"
              value={searchDateFrom}
              onChange={(e) => setSearchDateFrom(e.target.value)}
              className="w-36 h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="searchDateTo" className="text-sm">To Date</Label>
            <Input
              id="searchDateTo"
              type="date"
              value={searchDateTo}
              onChange={(e) => setSearchDateTo(e.target.value)}
              className="w-36 h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="searchStatus" className="text-sm">Status</Label>
            <Select value={searchStatus} onValueChange={setSearchStatus}>
              <SelectTrigger className="w-36 h-9 text-sm">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
                <SelectItem value="Refunded">Refunded</SelectItem>
                <SelectItem value="Partially Refunded">Partially Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleSearch}
            disabled={isSearching}
            className="h-9 px-3 text-sm"
          >
            {isSearching ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Search className="w-4 h-4 mr-2" />
            )}
            Search
          </Button>
          {searchActive && (
            <Button
              variant="outline"
              onClick={clearSearch}
              className="h-9 px-3 text-sm"
            >
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center">
        <h3>
          {searchActive
            ? `Search Results (${displayedOrders.length} order${displayedOrders.length !== 1 ? "s" : ""})`
            : `Recent Orders (${displayedOrders.length} orders)`}
        </h3>
      </div>

      <ScrollArea className="h-[calc(100vh-380px)]">
        {isLoading || isSearching ? (
          <div className="flex items-center justify-center p-8">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            {searchActive ? "No orders found matching your criteria" : "No orders yet"}
          </div>
        ) : (
          <div className="space-y-4">
            {displayedOrders.map((order) => (
              <div key={order.id} className="border rounded-lg p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4>Order #{order.id}</h4>
                    <p className="text-muted-foreground">{order.timestamp.toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(order.orderDetails.notes)}
                    <Badge variant="outline">{order.orderDetails.deliveryMethod}</Badge>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-muted-foreground">Placed By</p>
                    <p>{order.orderDetails.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <p className="capitalize">{order.orderDetails.notes}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t pt-3">
                  <div>
                    <span className="font-semibold">Total: </span>
                    <span className="font-semibold">${order.total.toFixed(2)}</span>
                  </div>
                  <div className="flex gap-2">


                    {(order.orderDetails.notes === "completed" && (order.orderDetails.name.match(/^Employee/) == null)) && (<Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUndoComplete(order.id)}
                      className="gap-1 hover:opacity-90"
                      style={{ backgroundColor: '#c72208ff', color: 'white' }}
                    >
                      Undo Completion
                    </Button>)}
                    


                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewOrder(order.id)}
                      className="gap-1"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </Button>
                    {isManager && canCancelRefund(order.orderDetails.notes) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelRefund(order.id, order.total, order.orderDetails.notes)}
                        className="gap-1 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                      >
                        <XCircle className="w-4 h-4" />
                        {order.orderDetails.notes === "In Progress" ? "Cancel & Refund" : "Refund"}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Order Details Dialog */}
      <OrderDetailsDialog
        open={orderDetailsOpen}
        onClose={() => setOrderDetailsOpen(false)}
        orderId={selectedOrderId}
        onCancelRefund={handleCancelRefund}
        onEdit={handleEditOrder}
        onDelete={handleDeleteOrder}
        userRole={userRole}
      />

      {/* Cancel & Refund Dialog */}
      {orderToCancelRefund && (
        <CancelRefundDialog
          open={cancelRefundDialogOpen}
          onClose={() => {
            setCancelRefundDialogOpen(false);
            setOrderToCancelRefund(null);
          }}
          onCancelRefund={processCancelRefund}
          orderId={orderToCancelRefund.id}
          orderTotal={orderToCancelRefund.total}
          orderStatus={orderToCancelRefund.status}
          isLoading={actionLoading}
        />
      )}

      {/* Delete Order Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete Order #{orderToDelete}?
              This action cannot be undone and will remove all order data including
              payment records and order items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={actionLoading}
              onClick={() => {
                setDeleteDialogOpen(false);
                setOrderToDelete(null);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={processDeleteOrder}
              disabled={actionLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoading ? "Deleting..." : "Delete Order"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
