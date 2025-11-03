import { ManagerDashboard } from "../components/ManagerDashboard";
import { Order, User } from "../types";
import { products } from "../data/products";

interface ManagerPageProps {
  user: User;
  orders: Order[];
  onClose: () => void;
  onResetDailySales: () => void;
  onLogout: () => void;
}

export function ManagerPage({ user, orders, onClose, onResetDailySales, onLogout }: ManagerPageProps) {
  return (
    <ManagerDashboard
      orders={orders}
      products={products}
      onClose={onClose}
      onResetDailySales={onResetDailySales}
      onLogout={onLogout}
      currentUser={user}
    />
  );
}
