import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { DemoGatewayPage } from "./pages/DemoGatewayPage";
import { KioskFlowManager } from "./pages/KioskFlowManager";
import { LoginPage } from "./pages/LoginPage";
import { CashierPage } from "./pages/CashierPage";
import { ManagerPage } from "./pages/ManagerPage";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { OrderProvider, useOrders } from "./contexts/OrderContext";

// Gateway page with navigation
function GatewayRoute() {
  const navigate = useNavigate();
  return (
    <DemoGatewayPage
      onSelectKiosk={() => navigate("/kiosk")}
      onSelectCashier={() => navigate("/login")}
    />
  );
}

// Kiosk page with navigation
function KioskRoute() {
  const navigate = useNavigate();
  return <KioskFlowManager onBackToGateway={() => navigate("/")} />;
}

// Login page with auth
function LoginRoute() {
  const { login, user } = useAuth();

  // Redirect to cashier if already logged in
  if (user) {
    return <Navigate to="/cashier" replace />;
  }

  return <LoginPage onLogin={login} />;
}

// Cashier page with auth and orders
function CashierRoute() {
  const { user, logout } = useAuth();
  const { addOrder } = useOrders();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <CashierPage
      user={user}
      onLogout={logout}
      onOpenManager={() => navigate("/manager")}
      onOrderComplete={addOrder}
    />
  );
}

// Manager page with auth and orders
function ManagerRoute() {
  const { user, logout } = useAuth();
  const { orders, resetOrders } = useOrders();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <ManagerPage
      user={user}
      orders={orders}
      onClose={() => navigate("/cashier")}
      onResetDailySales={resetOrders}
      onLogout={logout}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderProvider>
          <Routes>
            <Route path="/" element={<GatewayRoute />} />
            <Route path="/kiosk" element={<KioskRoute />} />
            <Route path="/login" element={<LoginRoute />} />
            <Route path="/cashier" element={<CashierRoute />} />
            <Route path="/manager" element={<ManagerRoute />} />
          </Routes>
          <Toaster />
        </OrderProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
