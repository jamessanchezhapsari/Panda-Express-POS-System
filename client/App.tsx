import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { DemoGatewayPage } from "./pages/DemoGatewayPage";
import { KioskFlowManager } from "./pages/KioskFlowManager";
import { LoginPage } from "./pages/LoginPage";
import { CashierPage } from "./pages/CashierPage";
import { ManagerPage } from "./pages/ManagerPage";
import KitchenPage from "./pages/KitchenPage";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { CustomerProvider } from "./contexts/CustomerContext";
import { OrderProvider, useOrders } from "./contexts/OrderContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { AccessibilityProvider } from "./contexts/AccessibilityContext";
import { KioskHome } from "./src/features/kiosk/pages/KioskHome";
import "./src/features/kiosk/styles/globals.css";
import "./src/features/kiosk/styles/kiosk.css";

// Gateway page with navigation
function GatewayRoute() {``
  const navigate = useNavigate();
  return (
    <DemoGatewayPage
      onSelectKiosk={() => navigate("/kiosk")}
      onSelectCashier={() => navigate("/login")}
    />
  );
}

// Kiosk idle/home screen
function KioskHomeRoute() {
  return <KioskHome />;
}

// Kiosk ordering flow
function KioskOrderRoute() {
  const navigate = useNavigate();
  return <KioskFlowManager onBackToGateway={() => navigate("/kiosk")} />;
}

// Login page with auth
function LoginRoute() {
  const { login, user } = useAuth();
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
      <AccessibilityProvider>
        <LanguageProvider>
          <AuthProvider>
            <CustomerProvider>
              <OrderProvider>
                <Routes>
                  <Route path="/" element={<GatewayRoute />} />
                  <Route path="/kiosk" element={<KioskHomeRoute />} />
                  <Route path="/kiosk/order" element={<KioskOrderRoute />} />
                  <Route path="/login" element={<LoginRoute />} />
                  <Route path="/cashier" element={<CashierRoute />} />
                  <Route path="/manager" element={<ManagerRoute />} />
                  <Route path="/kitchen" element={<KitchenPage />} />
                </Routes>
                <Toaster />
              </OrderProvider>
            </CustomerProvider>
          </AuthProvider>
        </LanguageProvider>
      </AccessibilityProvider>
    </BrowserRouter>
  );
}
