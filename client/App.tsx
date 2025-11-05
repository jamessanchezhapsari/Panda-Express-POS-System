import { useState } from "react";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { DemoGatewayPage } from "./pages/DemoGatewayPage";
import { KioskFlowManager } from "./pages/KioskFlowManager";
import { LoginPage } from "./pages/LoginPage";
import { CashierPage } from "./pages/CashierPage";
import { ManagerPage } from "./pages/ManagerPage";
import { Order, User } from "./types";

type Page = "gateway" | "kiosk" | "login" | "cashier" | "manager";

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>("gateway");
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  const handleLogin = (user: User) => {
    setLoggedInUser(user);
    setCurrentPage("cashier");
    const first = (user.full_name || "").split(" ")[0] || "Welcome";
    toast.success(`Welcome, ${first}!`);
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    setCurrentPage("login");
    toast.success("Logged out successfully");
  };

  const handleOpenManager = () => setCurrentPage("manager");
  const handleCloseManager = () => setCurrentPage("cashier");

  const handleOrderComplete = (order: Order) => {
    setOrders(prev => [order, ...prev]);
  };

  const handleResetDailySales = () => {
    const today = new Date().toISOString().split("T")[0];
    setOrders(prev =>
      prev.filter(o => o.timestamp.toISOString().split("T")[0] !== today)
    );
  };

  return (
    <>
      {currentPage === "gateway" && (
        <DemoGatewayPage
          onSelectKiosk={() => setCurrentPage("kiosk")}
          onSelectCashier={() => setCurrentPage("login")}
        />
      )}

      {currentPage === "kiosk" && (
        <KioskFlowManager onBackToGateway={() => setCurrentPage("gateway")} />
      )}

      {currentPage === "login" && <LoginPage onLogin={handleLogin} />}

      {currentPage === "cashier" && loggedInUser && (
        <CashierPage
          user={loggedInUser}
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
