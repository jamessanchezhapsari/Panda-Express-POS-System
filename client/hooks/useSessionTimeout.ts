import { useEffect, useRef, useCallback } from "react";
import { API_ENDPOINTS } from "../config";
import { authFetch, setAuthToken } from "../utils/authFetch";

const INACTIVITY_TIMEOUT = 14 * 60 * 1000; // 14 minutes (refresh before 15min expiry)
const WARNING_BEFORE_TIMEOUT = 60 * 1000; // 1 minute warning

interface UseSessionTimeoutOptions {
  onSessionExpiring?: () => void;
  onSessionExpired?: () => void;
  enabled?: boolean;
}

export function useSessionTimeout({
  onSessionExpiring,
  onSessionExpired,
  enabled = true,
}: UseSessionTimeoutOptions = {}) {
  const timeoutRef = useRef<number | null>(null);
  const warningRef = useRef<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const clearTimers = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (warningRef.current) {
      window.clearTimeout(warningRef.current);
      warningRef.current = null;
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const response = await authFetch(API_ENDPOINTS.AUTH.REFRESH, {
        method: "POST",
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token) {
          setAuthToken(data.token);
        }
        console.log("[SessionTimeout] Session refreshed successfully");
        lastActivityRef.current = Date.now();
        return true;
      } else {
        console.log(
          "[SessionTimeout] Session refresh failed - session expired"
        );
        onSessionExpired?.();
        return false;
      }
    } catch (error) {
      console.error("[SessionTimeout] Failed to refresh session:", error);
      return false;
    }
  }, [onSessionExpired]);

  const resetTimers = useCallback(() => {
    if (!enabled) return;

    clearTimers();
    lastActivityRef.current = Date.now();

    // Set warning timer
    warningRef.current = window.setTimeout(() => {
      onSessionExpiring?.();
    }, INACTIVITY_TIMEOUT - WARNING_BEFORE_TIMEOUT);

    // Set timeout timer - attempt to refresh session
    timeoutRef.current = window.setTimeout(async () => {
      const refreshed = await refreshSession();
      if (refreshed) {
        resetTimers();
      }
    }, INACTIVITY_TIMEOUT);
  }, [enabled, clearTimers, onSessionExpiring, refreshSession]);

  // Track user activity
  useEffect(() => {
    if (!enabled) return;

    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    const handleActivity = () => {
      const now = Date.now();
      // Only reset if at least 1 minute has passed since last activity
      if (now - lastActivityRef.current > 60 * 1000) {
        resetTimers();
      }
    };

    activityEvents.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Initial timer setup
    resetTimers();

    return () => {
      clearTimers();
      activityEvents.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [enabled, resetTimers, clearTimers]);

  return {
    refreshSession,
    resetTimers,
  };
}

export default useSessionTimeout;
