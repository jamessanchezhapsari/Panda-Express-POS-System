/**
 * @fileoverview Main application entry point and routing configuration.
 * Sets up React Router, context providers, and lazy-loaded page components.
 * @module App
 */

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

/** Lazy-loaded demo gateway page for role selection. */
const DemoGatewayPage = lazy(() =>
  import("./pages/DemoGatewayPage").then((mod) => ({ default: mod.DemoGatewayPage })),
);
/** Lazy-loaded kiosk ordering flow manager. */
const KioskFlowManager = lazy(() =>
  import("./pages/KioskFlowManager").then((mod) => ({ default: mod.KioskFlowManager })),
);
/** Lazy-loaded employee login page. */
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((mod) => ({ default: mod.LoginPage })),
);
/** Lazy-loaded cashier point-of-sale page. */
const CashierPage = lazy(() =>
  import("./pages/CashierPage").then((mod) => ({ default: mod.CashierPage })),
);
/** Lazy-loaded manager dashboard page. */
const ManagerPage = lazy(() =>
  import("./pages/ManagerPage").then((mod) => ({ default: mod.ManagerPage })),
);
/** Lazy-loaded kitchen display page. */
const KitchenPage = lazy(() => import("./pages/KitchenPage"));
/** Lazy-loaded menu board display page. */
const MenuBoardPage = lazy(() =>
  import("./pages/MenuBoardPage").then((mod) => ({ default: mod.MenuBoardPage })),
);
/** Lazy-loaded API documentation page. */
const DocsPage = lazy(() => import("./pages/DocsPage"));

/**
 * Gateway route component for role/mode selection.
 * Renders the demo gateway page with navigation handlers.
 * @returns {JSX.Element} The gateway page with navigation callbacks.
 */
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

/**
 * Kiosk idle/home screen route component.
 * Parses kiosk ID from URL params and wraps idle screen with status provider.
 * @returns {JSX.Element} The kiosk idle screen wrapped with status monitoring.
 */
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

/**
 * Kiosk ordering flow route component.
 * Manages the full kiosk ordering experience with status monitoring.
 * @returns {JSX.Element} The kiosk flow manager wrapped with status provider.
 */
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

/**
 * Login route component with authentication handling.
 * Redirects authenticated users and handles login with optional redirect.
 * @returns {JSX.Element} Login page or redirect based on auth state.
 */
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

/**
 * Cashier route component with authentication and order management.
 * Requires authentication; redirects to login if not authenticated.
 * @returns {JSX.Element} Cashier page or redirect to login.
 */
function CashierRoute() {
  const { user, logout } = useAuth();
  const { addOrder } = useOrders();
  const navigate = useNavigate();
  // Only cashiers/managers/admins can access the cashier view
  const allowedRoles = ["cashier", "manager", "admin"];
  if (!user || !allowedRoles.includes(user.role)) {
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

/**
 * Manager route component with authentication and dashboard access.
 * Requires authentication; provides order management and reporting access.
 * @returns {JSX.Element} Manager dashboard or redirect to login.
 */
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

/**
 * Main application component with routing and context providers.
 * Sets up the provider hierarchy and defines all application routes.
 * @returns {JSX.Element} The complete application with routing.
 */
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
