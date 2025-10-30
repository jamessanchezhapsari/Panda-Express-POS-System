import { useState } from "react";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { LoginPage } from "./pages/LoginPage";
import { CashierPage } from "./pages/CashierPage";
import { ManagerPage } from "./pages/ManagerPage";
import { Order, User } from "./types";

type Page = "login" | "cashier" | "manager";

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>("login");
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  const handleLogin = (username: string, role: string) => {
    setLoggedInUser({ username, role });
    setCurrentPage("cashier");
    toast.success(`Welcome, ${username}!`);
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    setCurrentPage("login");
    toast.success("Logged out successfully");
  };

  const handleOpenManager = () => {
    setCurrentPage("manager");
  };

  const handleCloseManager = () => {
    setCurrentPage("cashier");
  };

  const handleOrderComplete = (order: Order) => {
    setOrders(prevOrders => [order, ...prevOrders]);
    console.log("Order placed:", order);
  };

  const handleResetDailySales = () => {
    // Filter out today's orders
    const today = new Date().toISOString().split('T')[0];
    const remainingOrders = orders.filter(order => {
      const orderDate = order.timestamp.toISOString().split('T')[0];
      return orderDate !== today;
    });
    setOrders(remainingOrders);
  };

  return (
    <>
      {currentPage === "login" && (
        <LoginPage onLogin={handleLogin} />
      )}

      {currentPage === "cashier" && loggedInUser && (
        <CashierPage
          user={loggedInUser}
          orders={orders}
          onLogout={handleLogout}
          onOpenManager={handleOpenManager}
          onOrderComplete={handleOrderComplete}
        />
      )}

      {currentPage === "manager" && loggedInUser && (
        <ManagerPage
          user={loggedInUser}
          orders={orders}
          onClose={handleCloseManager}
          onResetDailySales={handleResetDailySales}
          onLogout={handleLogout}
        />
      )}

      <Toaster />
    </>
  );
}
