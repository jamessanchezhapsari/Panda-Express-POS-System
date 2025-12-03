import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { API_ENDPOINTS } from "@/config";
import { AlertTriangle, Lock, Wrench, WifiOff, XCircle } from "lucide-react";

type KioskStatus = "active" | "locked" | "maintenance" | "offline" | "invalid";

interface KioskStatusContextType {
  kioskId: number;
  status: KioskStatus;
  isLoading: boolean;
  error: string | null;
  isValid: boolean;
  checkStatus: () => Promise<void>;
}

const KioskStatusContext = createContext<KioskStatusContextType | null>(null);

export function useKioskStatus() {
  const context = useContext(KioskStatusContext);
  if (!context) {
    throw new Error("useKioskStatus must be used within a KioskStatusProvider");
  }
  return context;
}

interface KioskStatusProviderProps {
  children: ReactNode;
  kioskId: number;
}

export function KioskStatusProvider({ children, kioskId }: KioskStatusProviderProps) {
  const [status, setStatus] = useState<KioskStatus>("active");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(true);

  const checkStatus = useCallback(async () => {
    try {
      // Use heartbeat endpoint - it updates last_ping and returns status
      const response = await fetch(API_ENDPOINTS.KIOSK_MANAGEMENT.HEARTBEAT(kioskId), {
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

  // Poll heartbeat every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      checkStatus();
    }, 30000);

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

interface KioskBlockedOverlayProps {
  status: KioskStatus;
}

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
