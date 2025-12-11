/**
 * @fileoverview Kitchen display order queue component.
 * Real-time order display for kitchen staff with priority sorting and audio alerts.
 * @module components/kitchen/OrderQueue
 */

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { Order } from "./types";
import { API_ENDPOINTS, API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import pandaLogo from "../../assets/panda-logo.svg";
import {
  getKitchenSettings,
  isBottleneckItem,
  getItemPrepTime,
  KitchenPriorityWeights,
  DEFAULT_PRIORITY_WEIGHTS,
} from "../../utils/kitchenSettings";
import {
  playNewOrderSound,
  playCompletedSound,
  initializeAudio,
} from "../../utils/kitchenAudio";

/**
 * Kitchen display component showing the active order queue.
 * Features:
 * - Real-time WebSocket updates for new orders
 * - Priority sorting based on wait time and order complexity
 * - Visual indicators for order age and bottleneck items
 * - Audio alerts for new orders and completions
 * - One-click order completion
 * - Configurable priority weights from manager settings
 *
 * @returns {JSX.Element} The kitchen display interface.
 */
export default function KitchenDisplay(): JSX.Element {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [priorityWeights, setPriorityWeights] = useState<KitchenPriorityWeights>(DEFAULT_PRIORITY_WEIGHTS);
  const [audioEnabled, setAudioEnabled] = useState(true);

  // Refs must be declared at the top level
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | undefined>(undefined);
  const reconnectAttemptRef = useRef<number>(0);
  const prevOrderIdsRef = useRef<Set<number>>(new Set());
  const isInitialLoadRef = useRef(true);
  const audioEnabledRef = useRef(audioEnabled);

  // Keep audioEnabledRef in sync with state
  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  // Load settings from localStorage on mount and listen for changes
  useEffect(() => {
    const loadSettings = () => {
      const settings = getKitchenSettings();
      setPriorityWeights(settings.priorityWeights);
      setAudioEnabled(settings.audioEnabled);
    };

    loadSettings();

    // Listen for storage events (from manager dashboard)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "kitchen-display-settings") {
        loadSettings();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Initialize audio on first user interaction
  useEffect(() => {
    const handleInteraction = () => {
      initializeAudio();
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };

    document.addEventListener("click", handleInteraction);
    document.addEventListener("keydown", handleInteraction);

    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, []);

  // Update current time every 30 seconds to refresh age indicators
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, []);

  // Calculate order age in minutes
  function getOrderAge(orderTimestamp: Date | string): number {
    const orderDate = new Date(orderTimestamp);
    const diffMs = currentTime.getTime() - orderDate.getTime();
    return Math.floor(diffMs / 60000); // Convert to minutes
  }

  // Get CSS classes based on order age
  function getAgeIndicatorClass(ageMinutes: number): string {
    if (ageMinutes < 5) return "border-t-4 border-green-500";
    if (ageMinutes < 15) return "border-t-4 border-yellow-500";
    return "border-t-4 border-red-500";
  }

  // Get age badge color
  function getAgeBadgeClass(ageMinutes: number): string {
    if (ageMinutes < 5) return "bg-green-100 text-green-800";
    if (ageMinutes < 15) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  }

  // Calculate estimated prep time for an order
  const estimateOrderPrepTime = useCallback((order: Order): number => {
    let totalPrepTime = 0;

    // Calculate from combos
    if (order.combos) {
      order.combos.forEach((combo) => {
        combo.items.forEach((item) => {
          const isBottleneck = isBottleneckItem(item.name);
          const prepTime = getItemPrepTime(item.type, isBottleneck);
          totalPrepTime += prepTime * item.quantity;
        });
      });
    }

    // Calculate from individual items
    if (order.items) {
      order.items.forEach((item) => {
        const isBottleneck = isBottleneckItem(item.name);
        const prepTime = getItemPrepTime(item.type, isBottleneck);
        totalPrepTime += prepTime * item.quantity;
      });
    }

    return totalPrepTime;
  }, []);

  // Check if order has any bottleneck items
  const hasBottleneckItems = useCallback((order: Order): boolean => {
    if (order.combos) {
      for (const combo of order.combos) {
        for (const item of combo.items) {
          if (isBottleneckItem(item.name)) return true;
        }
      }
    }

    if (order.items) {
      for (const item of order.items) {
        if (isBottleneckItem(item.name)) return true;
      }
    }

    return false;
  }, []);

  // Calculate priority score for an order
  const calculatePriority = useCallback((order: Order): number => {
    const ageMinutes = getOrderAge(order.order_timestamp);

    // Factor 1: Age (higher score for older orders)
    const ageScore = ageMinutes * priorityWeights.ageWeight;

    // Factor 2: Order type urgency (dine-in customers are waiting at table)
    const urgencyScore = order.order_type === 1 ? priorityWeights.dineInBonus : 0;

    // Factor 3: Bottleneck items (need to start sooner due to longer prep)
    const bottleneckScore = hasBottleneckItems(order) ? priorityWeights.bottleneckBonus : 0;

    // Factor 4: Total prep time estimate (longer prep = higher priority)
    const totalPrepTime = estimateOrderPrepTime(order);
    const prepScore = totalPrepTime * priorityWeights.prepTimeMultiplier;

    return ageScore + urgencyScore + bottleneckScore + prepScore;
  }, [priorityWeights, hasBottleneckItems, estimateOrderPrepTime]);

  // Sort orders by priority (highest first)
  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => calculatePriority(b) - calculatePriority(a));
  }, [orders, calculatePriority, currentTime]);

  // Handle new orders detection and audio notification
  const handleOrdersUpdate = useCallback((newOrders: Order[]) => {
    const currentIds = new Set(newOrders.map((o) => o.id));

    // Check for new orders (not in previous set)
    if (!isInitialLoadRef.current && prevOrderIdsRef.current.size > 0) {
      const newOrderIds = newOrders.filter((o) => !prevOrderIdsRef.current.has(o.id));
      if (newOrderIds.length > 0 && audioEnabledRef.current) {
        console.log("[Kitchen] New order detected, playing sound");
        playNewOrderSound();
      }
    }

    prevOrderIdsRef.current = currentIds;
    isInitialLoadRef.current = false;
    setOrders(newOrders);
  }, []); // No dependencies - uses refs for mutable values

  useEffect(() => {
    async function fetchOrders() {
      try {
        setError(null);
        setLoading(true);
        const orderQueue = await authFetch(API_ENDPOINTS.ORDER.UNFINISHED, { credentials: "include" });

        if (!orderQueue.ok) {
          let body: any;
          try { body = await orderQueue.json(); } catch { body = await orderQueue.text(); }
          const msg = typeof body === "object" ? JSON.stringify(body) : String(body);
          throw new Error(`Fetch failed: ${orderQueue.status} ${orderQueue.statusText} - ${msg}`);
        }

        const data = await orderQueue.json();
        console.log("Orders:", data);

        if (Array.isArray(data)) {
          handleOrdersUpdate(data as Order[]);
        } else {
          setOrders([]);
          setError("Server returned unexpected data for orders");
          console.error("Unexpected orders payload:", data);
        }

      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setError((err as Error)?.message ?? "Failed to fetch orders");
      } finally{
        setLoading(false);
      }
    }

    fetchOrders();

    // WebSocket for real-time updates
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

    function connect() {
      console.log("Attempting WS connect to", wsUrl, "attempt", reconnectAttemptRef.current);
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        console.log("WS connected to", wsUrl);
        reconnectAttemptRef.current = 0;
        setError(null); // Clear any connection errors
      });

      socket.addEventListener("message", (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg?.type === "orders" && Array.isArray(msg.data)) {
            handleOrdersUpdate(msg.data as Order[]);
            setLoading(false);
            setError(null); // Clear any errors on successful message
          }
        } catch (e) {
          console.error("Invalid WS message:", e);
        }
      });

      socket.addEventListener("error", (e) => {
        console.error("WS error:", e);
        // Don't set error state, let it retry silently
      });

      socket.addEventListener("close", (ev) => {
        console.warn("WS closed", ev.code, ev.reason);
        reconnectAttemptRef.current += 1;
        const delay = Math.min(30000, 500 * 2 ** reconnectAttemptRef.current);
        reconnectTimerRef.current = window.setTimeout(() => connect(), delay);
      });
    }

    connect();

    return () => {
      try {
        const s = socketRef.current;
        if (s && s.readyState === WebSocket.OPEN) s.close();
        if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      } catch (e) {}
    };
  }, [handleOrdersUpdate]);

  async function markAsCompleted(id: number) {
    try {
      const res = await authFetch(API_ENDPOINTS.ORDER.STATUS(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "Completed" })
      });

      if (!res.ok) {
        let body: any;
        try { body = await res.json(); } catch { body = await res.text(); }
        throw new Error(`Status update failed: ${res.status} ${res.statusText} - ${JSON.stringify(body)}`);
      }

      // Play completion sound
      if (audioEnabled) {
        playCompletedSound();
      }

      setOrders(prev => prev.filter(order => order.id !== id));
    } catch (err) {
      console.error("Failed to update order status:", err);
      setError((err as Error)?.message ?? "Failed to update order status");
    }
  }

  async function undoOrder() {
    try{

      const lastOrder = await authFetch(API_ENDPOINTS.ORDER.LASTCOMPLETED, {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      })

      if(!lastOrder.ok){
        let body: any;
        try { body = await lastOrder.json(); } catch { body = await lastOrder.text(); }
        throw new Error(`Status update failed: ${lastOrder.status} ${lastOrder.statusText} - ${JSON.stringify(body)}`);
      }


      const lastOrder_data = await lastOrder.json();
        console.log("Last Completed:", lastOrder_data);

      let orderId = lastOrder_data.id;


      const res = await authFetch(API_ENDPOINTS.ORDER.STATUS(orderId), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "In Progress" })
      })

      if (!res.ok) {
        let body: any;
        try { body = await res.json(); } catch { body = await res.text(); }
        throw new Error(`Status update failed: ${res.status} ${res.statusText} - ${JSON.stringify(body)}`);
      }

      console.log("Order Undo:", orderId);

    } catch(err){
      console.error("Failed to undo order completion:", err);
      setError((err as Error)?.message ?? "Failed to undo order completion");
    }

  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b bg-background">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
            <h1 className="text-xl font-semibold">Kitchen Display System</h1>
          </div>

          <div className="flex items-center gap-2">

            {/* Button at top-right */}
              <Button
                onClick={() => undoOrder()}
                className="hover:opacity-90"
                style={{ backgroundColor: '#c72208ff', color: 'white' }}
              >
                Undo
              </Button>

            <span className="text-sm text-muted-foreground">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'} in queue
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6">
            {loading && (
              <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">Loading orders...</p>
              </div>
            )}

            {error && (
              <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-md mb-4">
                Error: {error}
              </div>
            )}

            {!loading && !error && orders.length === 0 && (
              <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">No orders to display</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedOrders.map((order) => {
                const ageMinutes = getOrderAge(order.order_timestamp);
                const orderTypeLabel = order.order_type === 1 ? "Dine In" : "To Go";
                const orderTypeBadgeClass = order.order_type === 1
                  ? "bg-blue-100 text-blue-800"
                  : "bg-orange-100 text-orange-800";
                const hasBottleneck = hasBottleneckItems(order);
                return (
                <Card key={order.id} className={`hover:shadow-lg transition-shadow flex flex-col ${getAgeIndicatorClass(ageMinutes)}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Order #{order.id}</CardTitle>
                      <span className="text-sm text-muted-foreground">
                        {new Date(order.order_timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${orderTypeBadgeClass}`}>
                        {orderTypeLabel}
                      </span>
                      {hasBottleneck && (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                          WOK
                        </span>
                      )}
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getAgeBadgeClass(ageMinutes)}`}>
                        {ageMinutes}m
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1 min-h-5">
                      {order.customer_name && order.customer_name !== "Customer One"
                        ? `Customer: ${order.customer_name}`
                        : '\u00A0'}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col flex-1">
                    {/* Order Items - flex-1 to take available space */}
                    <div className="flex-1">
                      {(() => {
                        const hasCombos = !!order.combos && order.combos.length > 0;
                        const hasSingles = !!order.items && order.items.length > 0;

                        if (!hasCombos && !hasSingles) {
                          return (
                            <div className="text-sm text-muted-foreground">
                              No items
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-3">
                            {hasCombos && order.combos!.map((combo) => (
                              <div key={combo.combo_id} className="text-sm">
                                <div className="font-semibold text-foreground mb-1">
                                  {combo.combo_name}
                                </div>
                                <ul className="space-y-0.5 ml-2">
                                  {combo.items.map((item, itemIdx) => (
                                    <li key={itemIdx} className="text-muted-foreground">
                                      {item.quantity > 1 && `${item.quantity}x `}
                                      {item.name}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}

                            {hasSingles && (
                              <div className="text-sm">
                                <div className="font-semibold text-foreground mb-1">
                                  Items
                                </div>
                                <ul className="space-y-0.5 ml-2">
                                  {order.items!.map((item, idx) => (
                                    <li key={`single-${idx}`} className="text-muted-foreground">
                                      {item.quantity > 1 ? `${item.quantity}x ` : ""}
                                      {item.name}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Button at bottom */}
                    <Button
                      onClick={() => markAsCompleted(order.id)}
                      className="w-full hover:opacity-90 mt-4"
                      style={{ backgroundColor: '#030212', color: 'white' }}
                      size="lg"
                    >
                      Mark Complete
                    </Button>
                  </CardContent>
                </Card>
              )})}
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
