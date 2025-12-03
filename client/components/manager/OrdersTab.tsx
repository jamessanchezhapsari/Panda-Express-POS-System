import { RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import { Order } from "./types";

interface OrdersTabProps {
  recentOrders: Order[];
  isLoading: boolean;
  onFetchRecentOrders: () => Promise<void>;
}

export function OrdersTab({
  recentOrders,
  isLoading,
  onFetchRecentOrders,
}: OrdersTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3>Recent Orders (Last 100)</h3>
        <Button variant="outline" size="sm" onClick={onFetchRecentOrders} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
      <ScrollArea className="h-[calc(100vh-260px)]">
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            No orders yet
          </div>
        ) : (
          <div className="space-y-4">
            {recentOrders.map((order) => (
              <div key={order.id} className="border rounded-lg p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4>Order #{order.id}</h4>
                    <p className="text-muted-foreground">{order.timestamp.toLocaleString()}</p>
                  </div>
                  <Badge>{order.orderDetails.deliveryMethod}</Badge>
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

                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold">Total</span>
                  <span className="font-semibold">${order.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
