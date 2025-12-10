/**
 * @fileoverview Kitchen display status context provider.
 * Monitors kitchen display lock state via WebSocket and displays blocking overlays.
 * @module contexts/KitchenStatusContext
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { API_BASE_URL, API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { AlertTriangle, Lock, Wrench, WifiOff } from "lucide-react";

/**
 * Possible kitchen display status values.
 * @typedef {('active'|'locked'|'maintenance'|'offline')} KitchenStatus
 */
type KitchenStatus = "active" | "locked" | "maintenance" | "offline";

/**
 * Kitchen status data from the API.
 * @interface KitchenStatusData
 */
interface KitchenStatusData {
  /** Unique status record ID. */
  id: number;
  /** Current operational status. */
  status: KitchenStatus;
  /** ISO timestamp of last heartbeat. */
  last_ping: string | null;
  /** ISO timestamp when record was created. */
  created_at: string;
  /** ISO timestamp of last update. */
  updated_at: string;
}

/**
 * Kitchen status context value shape.
 * @interface KitchenStatusContextType
 */
interface KitchenStatusContextType {
  /** Current kitchen display status. */
  status: KitchenStatus;
  /** Whether status is being fetched. */
  isLoading: boolean;
  /** Error message if status check failed. */
  error: string | null;
  /** Function to manually refresh status. */
  checkStatus: () => Promise<void>;
}

const KitchenStatusContext = createContext<KitchenStatusContextType | null>(null);

/**
 * Hook to access the kitchen status context.
 * Must be used within a KitchenStatusProvider.
 * @returns {KitchenStatusContextType} Kitchen status data and checkStatus function.
 * @throws {Error} If used outside of KitchenStatusProvider.
 */
export function useKitchenStatus() {
  const context = useContext(KitchenStatusContext);
  if (!context) {
    throw new Error("useKitchenStatus must be used within a KitchenStatusProvider");
  }
  return context;
}

/**
 * Props for the KitchenStatusProvider component.
 * @interface KitchenStatusProviderProps
 */
interface KitchenStatusProviderProps {
  /** Child components to wrap. */
  children: ReactNode;
}

/**
 * Provider component that monitors kitchen display status in real-time.
 * Uses WebSocket for live updates and HTTP heartbeat as fallback.
 * Displays a blocking overlay when the kitchen is locked or in maintenance.
 *
 * @param {KitchenStatusProviderProps} props - Component props.
 * @returns {JSX.Element} The provider wrapper with blocking overlay if needed.
 */
export function KitchenStatusProvider({ children }: KitchenStatusProviderProps) {
  const [status, setStatus] = useState<KitchenStatus>("active");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // WebSocket refs
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | undefined>(undefined);
  const reconnectAttemptRef = useRef<number>(0);

  const checkStatus = useCallback(async () => {
    try {
      // Use heartbeat endpoint - it updates last_ping and returns status
      const response = await authFetch(API_ENDPOINTS.KITCHEN_STATUS.HEARTBEAT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Kitchen status record doesn't exist - treat as active (will auto-create)
          setStatus("active");
          setError(null);
          return;
        }
        throw new Error("Failed to check kitchen status");
      }

      const data = await response.json();
      setStatus(data.status || "active");
      setError(null);
    } catch (err) {
      console.error("Failed to check kitchen status:", err);
      // On network error, allow usage but log the error
      setStatus("active");
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check status on mount
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  // WebSocket connection for real-time status updates
  useEffect(() => {
    const connect = () => {
      // Construct WebSocket URL from API_BASE_URL
      const parsed = (() => {
        try {
          return new URL(API_BASE_URL as string);
        } catch {
          return null;
        }
      })();

      const wsUrl = parsed
        ? `${parsed.protocol === "https:" ? "wss:" : "ws:"}//${parsed.host}`
        : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`;

      console.log("[KitchenWS] Connecting to", wsUrl);

      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        console.log("[KitchenWS] Connected");
        reconnectAttemptRef.current = 0;
      });

      socket.addEventListener("message", (ev) => {
        try {
          const msg = JSON.parse(ev.data);

          // Listen for kitchen_status broadcast
          if (msg?.type === "kitchen_status" && msg.data) {
            console.log("[KitchenWS] Received status update:", msg.data.status);
            setStatus(msg.data.status as KitchenStatus);
          }
        } catch (e) {
          console.error("[KitchenWS] Failed to parse message:", e);
        }
      });

      socket.addEventListener("error", (e) => {
        console.error("[KitchenWS] Error:", e);
      });

      socket.addEventListener("close", (ev) => {
        console.warn("[KitchenWS] Closed", ev.code, ev.reason);

        // Exponential backoff reconnection (max 30 seconds)
        reconnectAttemptRef.current += 1;
        const delay = Math.min(30000, 500 * 2 ** reconnectAttemptRef.current);
        console.log(`[KitchenWS] Reconnecting in ${delay}ms...`);
        reconnectTimerRef.current = window.setTimeout(() => connect(), delay);
      });
    };

    connect();

    return () => {
      try {
        const s = socketRef.current;
        if (s && s.readyState === WebSocket.OPEN) {
          s.close();
        }
        if (reconnectTimerRef.current) {
          window.clearTimeout(reconnectTimerRef.current);
        }
      } catch (e) {
        console.error("[KitchenWS] Cleanup error:", e);
      }
    };
  }, []);

  // Heartbeat polling every 60 seconds
  // This serves as a fallback and keeps the last_ping updated for monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      checkStatus();
    }, 60000);

    return () => clearInterval(interval);
  }, [checkStatus]);

  const value: KitchenStatusContextType = {
    status,
    isLoading,
    error,
    checkStatus,
  };

  return (
    <KitchenStatusContext.Provider value={value}>
      {children}
      {/* Blocking overlay when kitchen is not active */}
      {!isLoading && status !== "active" && (
        <KitchenBlockedOverlay status={status} />
      )}
    </KitchenStatusContext.Provider>
  );
}

/**
 * Props for the KitchenBlockedOverlay component.
 * @interface KitchenBlockedOverlayProps
 */
interface KitchenBlockedOverlayProps {
  /** Current blocking status to display. */
  status: KitchenStatus;
}

/**
 * Full-screen blocking overlay displayed when kitchen display is unavailable.
 * Shows status-specific icon, title, and message.
 * @param {KitchenBlockedOverlayProps} props - Component props.
 * @returns {JSX.Element} The blocking overlay UI.
 */
function KitchenBlockedOverlay({ status }: KitchenBlockedOverlayProps) {
  const statusConfig: Record<Exclude<KitchenStatus, "active">, { icon: React.ReactNode; title: string; message: string; bgColor: string }> = {
    locked: {
      icon: <Lock className="w-24 h-24 text-white" />,
      title: "Kitchen Display Locked",
      message: "The kitchen display has been temporarily locked by a manager. Please contact a manager to unlock it.",
      bgColor: "from-red-600 to-red-800",
    },
    maintenance: {
      icon: <Wrench className="w-24 h-24 text-white" />,
      title: "Under Maintenance",
      message: "The kitchen display is currently under maintenance. Please wait for service to resume.",
      bgColor: "from-amber-600 to-amber-800",
    },
    offline: {
      icon: <WifiOff className="w-24 h-24 text-white" />,
      title: "Kitchen Display Offline",
      message: "The kitchen display is currently offline. Please check the network connection.",
      bgColor: "from-gray-600 to-gray-800",
    },
  };

  const config = statusConfig[status as Exclude<KitchenStatus, "active">];

  if (!config) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className={`bg-gradient-to-br ${config.bgColor} rounded-3xl p-12 max-w-lg mx-8 shadow-2xl text-center`}>
        <div className="flex justify-center mb-6">
          <div className="bg-white/20 rounded-full p-6">
            {config.icon}
          </div>
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">{config.title}</h1>
        <p className="text-xl text-white/90 mb-8">{config.message}</p>
        <div className="flex items-center justify-center gap-2 text-white/70">
          <AlertTriangle className="w-5 h-5" />
          <span>Please contact a manager for assistance</span>
        </div>
      </div>
    </div>
  );
}
