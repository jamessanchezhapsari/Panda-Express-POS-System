/**
 * @fileoverview Session timeout hook for automatic session management.
 * Tracks user activity and refreshes JWT tokens before expiry.
 * @module hooks/useSessionTimeout
 */

import { useEffect, useRef, useCallback } from "react";
import { API_ENDPOINTS } from "../config";
import { authFetch, setAuthToken } from "../utils/authFetch";

/** @constant {number} Inactivity timeout in milliseconds (14 minutes) */
const INACTIVITY_TIMEOUT = 14 * 60 * 1000;
/** @constant {number} Time before timeout to show warning (1 minute) */
const WARNING_BEFORE_TIMEOUT = 60 * 1000;

/**
 * Options for the useSessionTimeout hook.
 * @interface UseSessionTimeoutOptions
 */
interface UseSessionTimeoutOptions {
  /** Callback when session is about to expire */
  onSessionExpiring?: () => void;
  /** Callback when session has expired */
  onSessionExpired?: () => void;
  /** Whether the timeout tracking is active */
  enabled?: boolean;
}

/**
 * Custom hook for managing session timeouts with automatic token refresh.
 * Tracks user activity (mouse, keyboard, touch) and refreshes the session
 * before the 15-minute JWT expiry. Shows a warning 1 minute before timeout.
 *
 * @param {UseSessionTimeoutOptions} options - Configuration options.
 * @returns {{ refreshSession: Function, resetTimers: Function }} Session control functions.
 *
 * @example
 * useSessionTimeout({
 *   onSessionExpiring: () => toast.warning('Session expiring soon'),
 *   onSessionExpired: () => navigate('/login'),
 *   enabled: !!user,
 * });
 */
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
