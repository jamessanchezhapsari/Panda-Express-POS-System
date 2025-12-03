import { useState } from "react";
import { RefreshCw, Eye, XCircle, DollarSign, Search, X } from "lucide-react";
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
import { Order } from "./types";
import { OrderDetailsDialog } from "./OrderDetailsDialog";
import { ManagerApprovalDialog } from "./ManagerApprovalDialog";
import { RefundDialog } from "./RefundDialog";
import { API_ENDPOINTS } from "../../config";
import { toast } from "sonner";

interface OrdersTabProps {
  recentOrders: Order[];
  isLoading: boolean;
  onFetchRecentOrders: () => Promise<void>;
  userRole?: "admin" | "manager" | "cashier";
}

export function OrdersTab({
  recentOrders,
  isLoading,
  onFetchRecentOrders,
  userRole,
}: OrdersTabProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderDetailsOpen, setOrderDetailsOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<string | null>(null);
  const [orderToRefund, setOrderToRefund] = useState<{ id: string; total: number } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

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
        } else if (order.employee_id) {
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
            deliveryMethod: order.order_type === 1 ? "dine-in" : order.order_type === 2 ? "to-go" : "online",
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

  const handleCancelOrder = (orderId: string) => {
    setOrderToCancel(orderId);
    setOrderDetailsOpen(false);
    setCancelDialogOpen(true);
  };

  const handleRefundOrder = (orderId: string, total: number) => {
    setOrderToRefund({ id: orderId, total });
    setOrderDetailsOpen(false);
    setRefundDialogOpen(true);
  };

  const handleEditOrder = (orderId: string) => {
    // For now, show a message that editing is available through the kitchen/cashier interface
    toast.info("Order editing is available through the cashier interface for in-progress orders.");
    setOrderDetailsOpen(false);
  };

  const processCancelOrder = async (managerId: number, reason: string) => {
    if (!orderToCancel) return;

    setActionLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.ORDER.CANCEL(orderToCancel), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          manager_id: managerId,
          reason,
          restore_inventory: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to cancel order");
      }

      toast.success(`Order #${orderToCancel} has been cancelled`);
      setCancelDialogOpen(false);
      setOrderToCancel(null);
      onFetchRecentOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel order");
    } finally {
      setActionLoading(false);
    }
  };

  const processRefund = async (
    managerId: number,
    refundType: "full" | "partial",
    amount: number,
    reason: string
  ) => {
    if (!orderToRefund) return;

    setActionLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.ORDER.REFUND(orderToRefund.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          manager_id: managerId,
          refund_type: refundType,
          refund_amount: amount,
          reason,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process refund");
      }

      toast.success(
        `${refundType === "full" ? "Full" : "Partial"} refund of $${amount.toFixed(2)} processed for Order #${orderToRefund.id}`
      );
      setRefundDialogOpen(false);
      setOrderToRefund(null);
      onFetchRecentOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process refund");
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

  const canCancel = (status: string) => status === "In Progress";
  const canRefund = (status: string) => status === "Completed" || status === "In Progress";

  return (
    <div className="space-y-4">
      {/* Search Section */}
      <div className="bg-muted/30 rounded-lg p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-muted-foreground" />
          <h4 className="font-medium">Search Orders</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="searchOrderId" className="text-sm">Order #</Label>
            <Input
              id="searchOrderId"
              type="number"
              placeholder="Enter order ID"
              value={searchOrderId}
              onChange={(e) => setSearchOrderId(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="searchDateFrom" className="text-sm">From Date</Label>
            <Input
              id="searchDateFrom"
              type="date"
              value={searchDateFrom}
              onChange={(e) => setSearchDateFrom(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="searchDateTo" className="text-sm">To Date</Label>
            <Input
              id="searchDateTo"
              type="date"
              value={searchDateTo}
              onChange={(e) => setSearchDateTo(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="searchStatus" className="text-sm">Status</Label>
            <Select value={searchStatus} onValueChange={setSearchStatus}>
              <SelectTrigger className="h-9">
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

          <div className="flex items-end gap-2">
            <Button
              onClick={handleSearch}
              disabled={isSearching}
              className="h-9 flex-1"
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
                className="h-9"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center">
        <h3>
          {searchActive
            ? `Search Results (${displayedOrders.length} order${displayedOrders.length !== 1 ? "s" : ""})`
            : "Recent Orders (Last 100)"}
        </h3>
        {!searchActive && (
          <Button variant="outline" size="sm" onClick={onFetchRecentOrders} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        )}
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewOrder(order.id)}
                      className="gap-1"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </Button>
                    {isManager && canCancel(order.orderDetails.notes) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelOrder(order.id)}
                        className="gap-1 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel
                      </Button>
                    )}
                    {isManager && canRefund(order.orderDetails.notes) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRefundOrder(order.id, order.total)}
                        className="gap-1 text-green-600 hover:text-green-700 hover:bg-green-50"
                      >
                        <DollarSign className="w-4 h-4" />
                        Refund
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
        onCancel={handleCancelOrder}
        onRefund={handleRefundOrder}
        onEdit={handleEditOrder}
        userRole={userRole}
      />

      {/* Cancel Order Dialog */}
      <ManagerApprovalDialog
        open={cancelDialogOpen}
        onClose={() => {
          setCancelDialogOpen(false);
          setOrderToCancel(null);
        }}
        onApprove={processCancelOrder}
        title="Cancel Order"
        description={`Cancel Order #${orderToCancel}? This will restore inventory and mark the order as cancelled.`}
        actionLabel="Cancel Order"
        isLoading={actionLoading}
      />

      {/* Refund Dialog */}
      {orderToRefund && (
        <RefundDialog
          open={refundDialogOpen}
          onClose={() => {
            setRefundDialogOpen(false);
            setOrderToRefund(null);
          }}
          onRefund={processRefund}
          orderId={orderToRefund.id}
          orderTotal={orderToRefund.total}
          isLoading={actionLoading}
        />
      )}
    </div>
  );
}
