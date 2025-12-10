import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import PageTitle from "./components/PageTitle";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { CustomerProvider } from "./contexts/CustomerContext";
import { OrderProvider, useOrders } from "./contexts/OrderContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { AccessibilityProvider } from "./contexts/AccessibilityContext";
import { TextToSpeechProvider } from "./contexts/TextToSpeechContext";
import { KioskStatusProvider } from "./contexts/KioskStatusContext";
import { KioskIdleScreen } from "./src/features/kiosk/pages/KioskIdleScreen";
import "./src/features/kiosk/styles/globals.css";
import "./src/features/kiosk/styles/kiosk.css";

const DemoGatewayPage = lazy(() =>
  import("./pages/DemoGatewayPage").then((mod) => ({ default: mod.DemoGatewayPage })),
);
const KioskFlowManager = lazy(() =>
  import("./pages/KioskFlowManager").then((mod) => ({ default: mod.KioskFlowManager })),
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((mod) => ({ default: mod.LoginPage })),
);
const CashierPage = lazy(() =>
  import("./pages/CashierPage").then((mod) => ({ default: mod.CashierPage })),
);
const ManagerPage = lazy(() =>
  import("./pages/ManagerPage").then((mod) => ({ default: mod.ManagerPage })),
);
const KitchenPage = lazy(() => import("./pages/KitchenPage"));
const MenuBoardPage = lazy(() =>
  import("./pages/MenuBoardPage").then((mod) => ({ default: mod.MenuBoardPage })),
);
const DocsPage = lazy(() => import("./pages/DocsPage"));

// Gateway page with navigation
function GatewayRoute() {
  const navigate = useNavigate();
  return (
    <DemoGatewayPage
      onSelectKiosk={() => navigate("/kiosk")}
      onSelectCashier={() => navigate("/login")}
      onSelectKitchen={() => navigate("/kitchen")}
      onSelectMenu={() => navigate("/menu")}
    />
  );
}

// Kiosk idle/home screen
function KioskIdleRoute() {
  const { kioskId } = useParams<{ kioskId?: string }>();
  const parsedId = kioskId ? parseInt(kioskId, 10) : 1;
  // Use -1 for invalid IDs (NaN or non-positive) to trigger "invalid" status in KioskStatusProvider
  const numericKioskId = isNaN(parsedId) || parsedId <= 0 ? -1 : parsedId;

  return (
    <KioskStatusProvider kioskId={numericKioskId}>
      <KioskIdleScreen />
    </KioskStatusProvider>
  );
}

// Kiosk ordering flow
function KioskOrderRoute() {
  const navigate = useNavigate();
  const { kioskId } = useParams<{ kioskId?: string }>();
  const parsedId = kioskId ? parseInt(kioskId, 10) : 1;
  // Use -1 for invalid IDs (NaN or non-positive) to trigger "invalid" status in KioskStatusProvider
  const numericKioskId = isNaN(parsedId) || parsedId <= 0 ? -1 : parsedId;
  const kioskPath = kioskId ? `/kiosk/${kioskId}` : "/kiosk";

  return (
    <KioskStatusProvider kioskId={numericKioskId}>
      <KioskFlowManager onBackToGateway={() => navigate(kioskPath)} />
    </KioskStatusProvider>
  );
}

// Login page with auth
function LoginRoute() {
  const { login, user } = useAuth();
  const location = useLocation();

  // read redirect from ?redirect= (possibly /kitchen)
  const redirect = new URLSearchParams(location.search).get("redirect");

  // If already logged in:
  if (user) {
    // Handle special case: redirecting to /kitchen
    if (redirect === "/kitchen") {
      if (user.role === "manager" || user.role === "cook") {
        return <Navigate to="/kitchen" replace />;
      } else {
        // Cashiers cannot go to kitchen, go to dashboard
        return <Navigate to={`/${user.role}`} replace />;
      }
    }

    return <Navigate to={`/cashier`} replace />;
  }

  // If not logged in, pass redirect to login()
  return <LoginPage onLogin={(u, token) => login(u, token, redirect)} />;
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
  
  const handleEditOrder = (orderId: string) => {
    // Navigate to cashier page with editOrder parameter
    navigate(`/cashier?editOrder=${orderId}`);
  };
  
  return (
    <ManagerPage
      user={user}
      orders={orders}
      onClose={() => navigate("/cashier")}
      onResetDailySales={resetOrders}
      onLogout={logout}
      onEditOrder={handleEditOrder}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AccessibilityProvider>
        <TextToSpeechProvider>
          <LanguageProvider>
            <AuthProvider>
              <CustomerProvider>
                <OrderProvider>
                  <Suspense
                    fallback={
                      <div className="min-h-screen flex items-center justify-center">
                        <p className="text-lg font-medium text-muted-foreground">Loading...</p>
                      </div>
                    }
                  >
                    <Routes>
                      <Route path="/" element={<PageTitle title="Gateway"><GatewayRoute /></PageTitle>} />
                      <Route path="/kiosk" element={<PageTitle title="Kiosk Home"><KioskIdleRoute /></PageTitle>} />
                      <Route path="/kiosk/:kioskId" element={<PageTitle title="Kiosk Home"><KioskIdleRoute /></PageTitle>} />
                      <Route path="/kiosk/order" element={<PageTitle title="Kiosk Order"><KioskOrderRoute /></PageTitle>} />
                      <Route path="/kiosk/:kioskId/order" element={<PageTitle title="Kiosk Order"><KioskOrderRoute /></PageTitle>} />
                      <Route path="/login" element={<PageTitle title="Login"><LoginRoute /></PageTitle>} />
                      <Route path="/cashier" element={<PageTitle title="Cashier"><CashierRoute /></PageTitle>} />
                      <Route path="/manager" element={<PageTitle title="Manager"><ManagerRoute /></PageTitle>} />
                      <Route path="/kitchen" element={<PageTitle title="Kitchen"><KitchenPage /></PageTitle>} />
                      <Route path="/menu" element={<PageTitle title="Menu Board"><MenuBoardPage /></PageTitle>} />
                      <Route path="/docs" element={<PageTitle title="Documentation"><DocsPage /></PageTitle>} />
                    </Routes>
                  </Suspense>
                  <Toaster />
                </OrderProvider>
              </CustomerProvider>
            </AuthProvider>
          </LanguageProvider>
        </TextToSpeechProvider>
      </AccessibilityProvider>
    </BrowserRouter>
  );
}
