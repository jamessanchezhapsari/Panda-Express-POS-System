import { createContext, useContext, useState, ReactNode } from "react";
import { Order } from "../types";

interface OrderContextType {
  orders: Order[];
  addOrder: (order: Order) => void;
  resetOrders: () => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);

  const addOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
  };

  const resetOrders = () => {
    const today = new Date().toISOString().split("T")[0];
    setOrders((prev) =>
      prev.filter((o) => o.timestamp.toISOString().split("T")[0] !== today)
    );
  };

  return (
    <OrderContext.Provider value={{ orders, addOrder, resetOrders }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error("useOrders must be used within an OrderProvider");
  }
  return context;
}
