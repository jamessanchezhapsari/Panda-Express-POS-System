/**
 * @fileoverview WebSocket hook for real-time manager dashboard updates.
 * Provides live data for orders, inventory, employees, and kiosk status.
 * @module hooks/useManagerWebSocket
 */

import { useEffect, useRef, useCallback } from "react";
import { API_BASE_URL } from "../config";

/**
 * Types of WebSocket messages that can be received.
 * @typedef {('orders'|'recent_orders'|'inventory'|'employees'|'kiosks'|'kitchen_status')} WebSocketMessageType
 */
export type WebSocketMessageType =
  | "orders"
  | "recent_orders"
  | "inventory"
  | "employees"
  | "kiosks"
  | "kitchen_status";

/**
 * WebSocket message structure.
 * @interface WebSocketMessage
 */
export interface WebSocketMessage {
  /** Type of the message */
  type: WebSocketMessageType;
  /** Payload data */
  data: any;
}

/**
 * Options for the useManagerWebSocket hook.
 * @interface UseManagerWebSocketOptions
 */
interface UseManagerWebSocketOptions {
  /** Handler for unfinished orders updates */
  onOrders?: (data: any[]) => void;
  /** Handler for recent orders history updates */
  onRecentOrders?: (data: any[]) => void;
  /** Handler for inventory updates */
  onInventory?: (data: any[]) => void;
  /** Handler for employee list updates */
  onEmployees?: (data: any[]) => void;
  /** Handler for kiosk status updates */
  onKiosks?: (data: any[]) => void;
  /** Handler for kitchen display status updates */
  onKitchenStatus?: (data: any) => void;
  /** Handler for connection errors */
  onError?: (error: string) => void;
  /** Handler for successful connection */
  onConnect?: () => void;
  /** Handler for disconnection */
  onDisconnect?: () => void;
}

/**
 * Custom hook for WebSocket connection to receive real-time updates.
 * Automatically reconnects with exponential backoff on disconnection.
 * Connects to the same host as the API with ws/wss protocol.
 *
 * @param {UseManagerWebSocketOptions} options - Event handlers for different message types.
 * @returns {{ isConnected: boolean }} Connection status object.
 *
 * @example
 * const { isConnected } = useManagerWebSocket({
 *   onOrders: (orders) => setOrders(orders),
 *   onInventory: (inventory) => setInventory(inventory),
 * });
 */
export function useManagerWebSocket(options: UseManagerWebSocketOptions = {}) {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | undefined>(undefined);
  const reconnectAttemptRef = useRef<number>(0);
  const optionsRef = useRef(options);

  // Keep options ref updated
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const connect = useCallback(() => {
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
      : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${
          window.location.host
        }`;

    console.log(
      "[ManagerWS] Attempting connection to",
      wsUrl,
      "attempt",
      reconnectAttemptRef.current
    );

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.addEventListener("open", () => {
      console.log("[ManagerWS] Connected to", wsUrl);
      reconnectAttemptRef.current = 0;
      optionsRef.current.onConnect?.();
    });

    socket.addEventListener("message", (ev) => {
      try {
        const msg: WebSocketMessage = JSON.parse(ev.data);

        if (!msg?.type) {
          console.warn("[ManagerWS] Invalid message format:", msg);
          return;
        }

        switch (msg.type) {
          case "orders":
            if (Array.isArray(msg.data))
              optionsRef.current.onOrders?.(msg.data);
            break;
          case "recent_orders":
            if (Array.isArray(msg.data))
              optionsRef.current.onRecentOrders?.(msg.data);
            break;
          case "inventory":
            if (Array.isArray(msg.data))
              optionsRef.current.onInventory?.(msg.data);
            break;
          case "employees":
            if (Array.isArray(msg.data))
              optionsRef.current.onEmployees?.(msg.data);
            break;
          case "kiosks":
            if (Array.isArray(msg.data))
              optionsRef.current.onKiosks?.(msg.data);
            break;
          case "kitchen_status":
            if (msg.data) optionsRef.current.onKitchenStatus?.(msg.data);
            break;
          default:
            console.log("[ManagerWS] Unknown message type:", msg.type);
        }
      } catch (e) {
        console.error("[ManagerWS] Failed to parse message:", e);
      }
    });

    socket.addEventListener("error", (e) => {
      console.error("[ManagerWS] Error:", e);
      optionsRef.current.onError?.("WebSocket connection error");
    });

    socket.addEventListener("close", (ev) => {
      console.warn("[ManagerWS] Closed", ev.code, ev.reason);
      optionsRef.current.onDisconnect?.();

      // Exponential backoff reconnection (max 30 seconds)
      reconnectAttemptRef.current += 1;
      const delay = Math.min(30000, 500 * 2 ** reconnectAttemptRef.current);
      console.log(`[ManagerWS] Reconnecting in ${delay}ms...`);
      reconnectTimerRef.current = window.setTimeout(() => connect(), delay);
    });
  }, []);

  useEffect(() => {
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
        console.error("[ManagerWS] Cleanup error:", e);
      }
    };
  }, [connect]);

  return {
    isConnected: socketRef.current?.readyState === WebSocket.OPEN,
  };
}

export default useManagerWebSocket;
