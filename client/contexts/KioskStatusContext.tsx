/**
 * @fileoverview Kiosk status context provider for real-time kiosk monitoring.
 * Tracks kiosk lock state and displays blocking overlays when disabled.
 * @module contexts/KioskStatusContext
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { API_BASE_URL, API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { AlertTriangle, Lock, Wrench, WifiOff, XCircle } from "lucide-react";

/**
 * Possible kiosk status values.
 * @typedef {('active'|'locked'|'maintenance'|'offline'|'invalid')} KioskStatus
 */
type KioskStatus = "active" | "locked" | "maintenance" | "offline" | "invalid";

/**
 * Kiosk device information.
 * @interface Kiosk
 */
interface Kiosk {
  /** Unique kiosk identifier. */
  id: number;
  /** Display name of the kiosk. */
  name: string;
  /** Physical location description. */
  location: string;
  /** Current operational status. */
  status: KioskStatus;
  /** ISO timestamp of last heartbeat. */
  last_ping: string | null;
}

/**
 * Kiosk status context value shape.
 * @interface KioskStatusContextType
 */
interface KioskStatusContextType {
  /** ID of the monitored kiosk. */
  kioskId: number;
  /** Current kiosk status. */
  status: KioskStatus;
  /** Whether status is being fetched. */
  isLoading: boolean;
  /** Error message if status check failed. */
  error: string | null;
  /** Whether the kiosk ID is valid. */
  isValid: boolean;
  /** Function to manually refresh status. */
  checkStatus: () => Promise<void>;
}

const KioskStatusContext = createContext<KioskStatusContextType | null>(null);

/**
 * Hook to access the kiosk status context.
 * Must be used within a KioskStatusProvider.
 *
 * @returns {KioskStatusContextType} Kiosk status data and checkStatus function.
 * @throws {Error} If used outside of KioskStatusProvider.
 */
export function useKioskStatus() {
  const context = useContext(KioskStatusContext);
  if (!context) {
    throw new Error("useKioskStatus must be used within a KioskStatusProvider");
  }
  return context;
}

/**
 * Props for the KioskStatusProvider component.
 * @interface KioskStatusProviderProps
 */
interface KioskStatusProviderProps {
  /** Child components to wrap. */
  children: ReactNode;
  /** ID of the kiosk to monitor. */
  kioskId: number;
}

/**
 * Provider component that monitors kiosk status in real-time.
 * Uses WebSocket for live updates and HTTP polling as fallback.
 * Displays a blocking overlay when the kiosk is locked, in maintenance, or offline.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Child components to wrap.
 * @param {number} props.kioskId - ID of the kiosk to monitor.
 * @returns {JSX.Element} The provider wrapper with blocking overlay if needed.
 */
export function KioskStatusProvider({ children, kioskId }: KioskStatusProviderProps) {
  const [status, setStatus] = useState<KioskStatus>("active");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(true);

  // WebSocket refs
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | undefined>(undefined);
  const reconnectAttemptRef = useRef<number>(0);

  const checkStatus = useCallback(async () => {
    try {
      // Use heartbeat endpoint - it updates last_ping and returns status
      const response = await authFetch(API_ENDPOINTS.KIOSK_MANAGEMENT.HEARTBEAT(kioskId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (!response.ok) {
        // If kiosk doesn't exist in DB, mark as invalid and block access
        if (response.status === 404) {
          setStatus("invalid");
          setIsValid(false);
          setError("Kiosk not found");
          return;
        }
        throw new Error("Failed to check kiosk status");
      }

      const data = await response.json();
      setStatus(data.status || "active");
      setIsValid(true);
      setError(null);
    } catch (err) {
      console.error("Failed to check kiosk status:", err);
      // On network error, allow usage but log the error
      setStatus("active");
      setIsValid(true);
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, [kioskId]);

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

      console.log("[KioskWS] Connecting to", wsUrl, "for kiosk", kioskId);

      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        console.log("[KioskWS] Connected");
        reconnectAttemptRef.current = 0;
      });

      socket.addEventListener("message", (ev) => {
        try {
          const msg = JSON.parse(ev.data);

          // Listen for kiosks broadcast
          if (msg?.type === "kiosks" && Array.isArray(msg.data)) {
            const myKiosk = msg.data.find((k: Kiosk) => k.id === kioskId);
            if (myKiosk) {
              console.log("[KioskWS] Received status update:", myKiosk.status);
              setStatus(myKiosk.status as KioskStatus);
              setIsValid(true);
            }
          }
        } catch (e) {
          console.error("[KioskWS] Failed to parse message:", e);
        }
      });

      socket.addEventListener("error", (e) => {
        console.error("[KioskWS] Error:", e);
      });

      socket.addEventListener("close", (ev) => {
        console.warn("[KioskWS] Closed", ev.code, ev.reason);

        // Exponential backoff reconnection (max 30 seconds)
        reconnectAttemptRef.current += 1;
        const delay = Math.min(30000, 500 * 2 ** reconnectAttemptRef.current);
        console.log(`[KioskWS] Reconnecting in ${delay}ms...`);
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
        console.error("[KioskWS] Cleanup error:", e);
      }
    };
  }, [kioskId]);

  // Heartbeat polling every 60 seconds (reduced from 30s since WebSocket handles real-time updates)
  // This serves as a fallback and keeps the last_ping updated for monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      checkStatus();
    }, 60000);

    return () => clearInterval(interval);
  }, [checkStatus]);

  const value: KioskStatusContextType = {
    kioskId,
    status,
    isLoading,
    error,
    isValid,
    checkStatus,
  };

  return (
    <KioskStatusContext.Provider value={value}>
      {children}
      {/* Blocking overlay when kiosk is not active or invalid */}
      {!isLoading && (status !== "active" || !isValid) && (
        <KioskBlockedOverlay status={status} />
      )}
    </KioskStatusContext.Provider>
  );
}

/**
 * Props for the KioskBlockedOverlay component.
 * @interface KioskBlockedOverlayProps
 */
interface KioskBlockedOverlayProps {
  /** Current blocking status to display. */
  status: KioskStatus;
}

/**
 * Full-screen blocking overlay displayed when kiosk is unavailable.
 * Shows status-specific icon, title, and message.
 * @param {KioskBlockedOverlayProps} props - Component props.
 * @returns {JSX.Element} The blocking overlay UI.
 */
function KioskBlockedOverlay({ status }: KioskBlockedOverlayProps) {
  const statusConfig: Record<Exclude<KioskStatus, "active">, { icon: React.ReactNode; title: string; message: string; bgColor: string }> = {
    locked: {
      icon: <Lock className="w-24 h-24 text-white" />,
      title: "Kiosk Temporarily Unavailable",
      message: "This kiosk has been temporarily locked. Please use another kiosk or visit the counter.",
      bgColor: "from-red-600 to-red-800",
    },
    maintenance: {
      icon: <Wrench className="w-24 h-24 text-white" />,
      title: "Under Maintenance",
      message: "This kiosk is currently being serviced. Please use another kiosk or visit the counter.",
      bgColor: "from-amber-600 to-amber-800",
    },
    offline: {
      icon: <WifiOff className="w-24 h-24 text-white" />,
      title: "Kiosk Offline",
      message: "This kiosk is currently offline. Please use another kiosk or visit the counter.",
      bgColor: "from-gray-600 to-gray-800",
    },
    invalid: {
      icon: <XCircle className="w-24 h-24 text-white" />,
      title: "Invalid Kiosk",
      message: "This kiosk does not exist. Please use a valid kiosk or visit the counter.",
      bgColor: "from-slate-700 to-slate-900",
    },
  };

  const config = statusConfig[status as Exclude<KioskStatus, "active">];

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
          <span>We apologize for the inconvenience</span>
        </div>
      </div>
    </div>
  );
}
