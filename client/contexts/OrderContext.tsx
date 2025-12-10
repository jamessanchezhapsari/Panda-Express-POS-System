/**
 * @fileoverview Order context provider for managing the current session's orders.
 * Handles order state and API persistence.
 * @module contexts/OrderContext
 */

import { createContext, useContext, useState, ReactNode } from "react";
import { Order } from "../types";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { toast } from "sonner";

/**
 * Order context type definition.
 * @interface OrderContextType
 */
interface OrderContextType {
  /** Orders recorded during the current session. */
  orders: Order[];
  /** Adds an order and optionally persists it for a specific employee. */
  addOrder: (order: Order, employeeId?: number) => void;
  /** Clears out today's orders from state. */
  resetOrders: () => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

/**
 * Provider component that manages order state for the current session.
 * Stores orders locally and persists them to the backend API.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Child components to wrap.
 * @returns {JSX.Element} The provider wrapper.
 */
export function OrderProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);

  const addOrder = async (order: Order, employeeId?: number) => {
    setOrders((prev) => [order, ...prev]);

    if (employeeId) {
      try {
        const response = await authFetch(API_ENDPOINTS.ORDER.CREATE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            employee_id: employeeId,
            order: {
              items: order.items || [],
              payment: {
                method: order.orderDetails?.paymentMethod || "cash",
                amount: order.total || 0
              },
            },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error("Order creation failed:", errorData);
          toast.error(`Failed to save order: ${errorData.error || "Server error"}`);
          return;
        }

        const result = await response.json();
        console.log("Order saved with ID:", result.order_id);
        toast.success(`Order #${result.order_id} saved successfully`);
      } catch (error) {
        console.error("Order submission error:", error);
        toast.error("Failed to submit order. Please try again.");
      }
    }
  };

  const resetOrders = () => {
    const today = new Date().toISOString().split("T")[0];
    setOrders((prev) =>
      prev.filter((o) => {
        const orderDate = o.timestamp instanceof Date
          ? o.timestamp.toISOString().split("T")[0]
          : new Date(o.timestamp).toISOString().split("T")[0];
        return orderDate !== today;
      })
    );
  };

  return (
    <OrderContext.Provider value={{ orders, addOrder, resetOrders }}>
      {children}
    </OrderContext.Provider>
  );
}

/**
 * Hook to access the order context.
 * Must be used within an OrderProvider.
 *
 * @returns {OrderContextType} Order context with orders array, addOrder, and resetOrders.
 * @throws {Error} If used outside of OrderProvider.
 *
 * @example
 * const { orders, addOrder } = useOrders();
 * addOrder(newOrder, employeeId);
 */
export function useOrders() {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error("useOrders must be used within an OrderProvider");
  }
  return context;
}
