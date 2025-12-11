/**
 * @fileoverview Manager dashboard component with tabs for all management functions.
 * Provides reports, inventory, menu, employee, and device management.
 * @module components/ManagerDashboard
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { SmallCheckbox } from "./SmallCheckbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "./ui/dialog";
import { LogOut, FileText, UtensilsCrossed, Package, Users, RefreshCw, Monitor, Eye, Edit } from "lucide-react";
import { Product } from "./ProductCard";
import pandaLogo from "../assets/panda-logo.svg";
import { User, XReport, Inventory, RestockHistory, Employee, SalesByDay, SalesByItem, InventoryItem, Ingredient, ProductUse, TopItems, CashTotals } from "../types";
import { API_ENDPOINTS } from "../config";
import { InventoryManagement, InventoryManagementHandle } from "./InventoryManagement";
import { Plus } from "lucide-react";
import { Order } from "./manager/types";
import { ZReportDialog } from "./manager/ZReportDialog";
import { ProductUseDialog } from "./manager/ProductUseDialog";
import { TopItemsDialog } from "./manager/TopItemsDialog";
import { EmployeeManagement as EmployeeManagementComponent } from "./manager/EmployeeManagement";
import { OrdersTab } from "./manager/OrdersTab";
import { MenuInventoryTab } from "./manager/MenuInventoryTab";
import { DeviceManagement } from "./manager/DeviceManagement";
import { formatHour, getTodayString, formatDate } from "./manager/utils";
import { useManagerWebSocket } from "../hooks/useManagerWebSocket";
import { authFetch } from "../utils/authFetch";

/**
 * Props for the ManagerDashboard component.
 * @interface ManagerDashboardProps
 */
interface ManagerDashboardProps {
  /** Recent orders for display. */
  orders: Order[];
  /** Menu products for management. */
  products: Product[];
  /** Handler to close the dashboard. */
  onClose: () => void;
  /** Handler to reset daily sales data. */
  onResetDailySales?: () => void;
  /** Handler to logout the user. */
  onLogout?: () => void;
  /** Currently logged in user. */
  currentUser?: User | null;
  /** Handler to edit an order. */
  onEditOrder?: (orderId: string) => void;
}

export function ManagerDashboard({
  orders,
  products: initialProducts,
  onClose,
  onResetDailySales,
  onLogout,
  currentUser,
  onEditOrder,
}: ManagerDashboardProps) {
  // to make item table/lists reactive and update after every dialog
  const [products, setProducts] = useState<Product[]>(initialProducts);

  // Calculate default dates: one month ago to today
  const today = new Date();
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(today.getMonth() - 1);

  const [dateFrom, setDateFrom] = useState(formatDate(oneMonthAgo));
  const [dateTo, setDateTo] = useState(formatDate(today));
  const [showZReport, setShowZReport] = useState(false);
  const [showZConfirm, setShowZConfirm] = useState(false);
  const [activeReport, setActiveReport] = useState<'orders' | 'xreport' | 'zreport' | 'cash' | 'salesbyday' | 'salesbyitem' | 'productuse' | 'topitems' | 'restockreport' | 'restockhistory'>('orders');
  const [showRestockHistoryInInventory, setShowRestockHistoryInInventory] = useState(false);
  const [showRestockReportInInventory, setShowRestockReportInInventory] = useState(false);

  // Ref for inventory management
  const inventoryManagementRef = useRef<InventoryManagementHandle>(null);

  // API Data States
  const [xReportData, setXReportData] = useState<XReport[]>([]);
  const [zReportData, setZReportData] = useState<XReport[]>([]);
  const [productUseData, setProductUseData] = useState<ProductUse[]>([]);
  const [topItemsData, setTopItemsData] = useState<TopItems[]>([]);
  const [cashTotalsData, setCashTotalsData] = useState<CashTotals[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [restockHistory, setRestockHistory] = useState<RestockHistory[]>([]);
  const [restockReport, setRestockReport] = useState<Inventory[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [salesByDay, setSalesByDay] = useState<SalesByDay[]>([]);
  const [salesByItem, setSalesByItem] = useState<SalesByItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Transform raw order data from API/WebSocket to Order interface
  const transformOrderData = useCallback((data: any[]): Order[] => {
    return data.map((order: any) => {
      let displayName = 'Guest';
      if (order.customer_name) {
        displayName = order.customer_name;
      } else if (order.employee_id != null) {
        displayName = `Employee #${order.employee_id}`;
      }

      return {
        id: order.id,
        items: [],
        orderDetails: {
          name: displayName,
          email: '',
          phone: '',
          address: '',
          deliveryMethod: order.order_type === 1 ? 'dine-in' : 'to-go',
          notes: order.order_status || '',
        },
        timestamp: new Date(order.order_timestamp),
        total: parseFloat(order.total_price) || 0,
      };
    });
  }, []);

  // WebSocket hook for real-time updates
  useManagerWebSocket({
    onRecentOrders: (data) => {
      console.log('[ManagerDashboard] Received recent_orders via WebSocket:', data.length, 'orders');
      setRecentOrders(transformOrderData(data));
    },
    onInventory: (data) => {
      console.log('[ManagerDashboard] Received inventory via WebSocket:', data.length, 'items');
      setInventory(data);
      // Update availability state
      const availabilityState = data.reduce(
        (acc: { [key: string]: boolean }, item: Inventory) => ({ ...acc, [item.id]: item.availability }),
        {}
      );
      setInventoryAvailability(availabilityState);
    },
    onEmployees: (data) => {
      console.log('[ManagerDashboard] Received employees via WebSocket:', data.length, 'employees');
      setEmployees(data);
    },
    onKiosks: (data) => {
      console.log('[ManagerDashboard] Received kiosks via WebSocket:', data.length, 'kiosks');
      // KioskManagement component handles its own state, but we could pass this down if needed
    },
  });

  //////// Menu Item buttons API integration ////////
  // Menu Item dialog management
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showPriceDialog, setShowPriceDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteDialog, setShowDeleteDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showIngredientsDialog, setShowIngredientsDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showEditMenuItemDialog, setShowEditMenuItemDialog] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState<Product | null>(null);
  const [menuItemFormData, setMenuItemFormData] = useState<{
    name: string;
    category: string;
    price: string;
    is_seasonal: boolean;
    is_premium?: boolean;
    premium_charge?: string;
  }>({
    name: "",
    category: "",
    price: "",
    is_seasonal: false,
    is_premium: false,
    premium_charge: "1.50"
  });
  // Form fields
  const [newItem, setNewItem] = useState({name:"", category:"", price:"", availability:true, is_seasonal: false, is_premium: false, premium_charge: "1.50", image_url: ""});
  const [newPrice, setNewPrice] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([
  { name: "", quantity: 0, unit: "", category: "", reorder_threshold: 0 },
]);
  const [tempId, setTempId] = useState<number | null>(null); // for ingredient editor menu item ID

  const [inventoryItems, setInventoryItems] = useState<
    { id: number; name: string; unit: string; category: string; reorder_threshold: number }[]
  >([]);

  const [deletedIngredients, setDeletedIngredients] = useState<Ingredient[]>([]);

  // Inventory Dialog Management
  const [showUpdateQtyDialog, setShowUpdateQtyDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteInventoryDialog, setShowDeleteInventoryDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });

  // For quantity input field
  const [newQuantity, setNewQuantity] = useState<number | "">("");

  const addIngredient = () => setIngredients([...ingredients, { name: "", quantity: 0 }]);
  const removeIngredient = (i: number) => {
    const ing = ingredients[i];
    // Only track deletions that have a real name to avoid sending empty rows
    if (ing?.name) {
      setDeletedIngredients(prev => [...prev, ing]);
    }
    setIngredients(ingredients.filter((_, idx) => idx !== i));
  };
  const handleIngredientChange = (i: number, key: keyof Ingredient, value: string | number) => {
    setIngredients(prev => {
      const updated = [...prev]
      updated[i] = { ...updated[i], [key]: value }
      return updated
    })
  };



  // Clear messages after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const [inventoryAvailability, setInventoryAvailability] = useState<{ [key: string]: boolean }>({});
  const [menuAvailability, setMenuAvailability] = useState<{ [key: string]: boolean }>({});

  // Initialize menu availability from products
  useEffect(() => {
    const availabilityState = products.reduce(
      (acc, item) => ({ ...acc, [item.id]: item.availability ?? true }),
      {}
    );
    setMenuAvailability(availabilityState);
  }, [products]);

  // Don't fetch any data on mount - let tabs load their own data when clicked
  useEffect(() => {
    console.log('[ManagerDashboard] Manager Dashboard mounted');
    // Fetch recent orders and X-Report since reports tab is default
    fetchRecentOrders();
    fetchXReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchXReport = async () => {
    console.log('[ManagerDashboard] Fetching X-Report...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.XREPORT, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch X-Report');
      const data = await response.json();
      console.log('[ManagerDashboard] X-Report data:', data);
      setXReportData(data);
      setActiveReport('xreport');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch X-Report');
      console.error('[ManagerDashboard] Error fetching X-Report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInventory = async () => {
    console.log('[ManagerDashboard] Fetching inventory...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.INVENTORY.ALL, {
        credentials: 'include',
      });

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = 'Failed to fetch inventory';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          // If JSON parsing fails, use status text
          errorMessage = `${errorMessage} (${response.status} ${response.statusText})`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('[ManagerDashboard] Inventory data:', data.length, 'items');
      setInventory(data);
      // Initialize availability state
      const availabilityState = data.reduce(
        (acc: { [key: string]: boolean }, item: Inventory) => ({ ...acc, [item.id]: item.availability }),
        {}
      );
      setInventoryAvailability(availabilityState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch inventory');
      console.error('[ManagerDashboard] Error fetching inventory:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRestockHistory = async () => {
    console.log('[ManagerDashboard] Fetching restock history...');
    setIsLoading(true);
    setError(null);
    try {
      // Use manager endpoint so we get item names and units joined from inventory
      const response = await authFetch(API_ENDPOINTS.MANAGER.RESTOCK_HISTORY, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch restock history');
      const data = await response.json();
      console.log('[ManagerDashboard] Restock history data:', data.length, 'items');
      setRestockHistory(data);
      setShowRestockHistoryInInventory(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch restock history');
      console.error('[ManagerDashboard] Error fetching restock history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployees = async () => {
    console.log('[ManagerDashboard] Fetching employees...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.EMPLOYEES, {
        credentials: 'include',
      });

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = 'Failed to fetch employees';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          // If JSON parsing fails, use status text
          errorMessage = `${errorMessage} (${response.status} ${response.statusText})`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('[ManagerDashboard] Employees data:', data.length, 'employees');
      setEmployees(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch employees');
      console.error('[ManagerDashboard] Error fetching employees:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSalesByDay = async () => {
    console.log('[ManagerDashboard] Fetching sales by day...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.SALES_BY_DAY(dateFrom, dateTo), {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch sales by day');
      const data = await response.json();
      console.log('[ManagerDashboard] Sales by day data:', data.length, 'days');
      setSalesByDay(data);
      setActiveReport('salesbyday');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch sales by day');
      console.error('[ManagerDashboard] Error fetching sales by day:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSalesByItem = async () => {
    console.log('[ManagerDashboard] Fetching sales by item...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.SALES_BY_ITEM(dateFrom, dateTo), {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch sales by item');
      const data = await response.json();
      console.log('[ManagerDashboard] Sales by item data:', data.length, 'items');
      setSalesByItem(data);
      setActiveReport('salesbyitem');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch sales by item');
      console.error('[ManagerDashboard] Error fetching sales by item:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProductUse = async () => {
    console.log('[ManagerDashboard] Fetching product usage...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.PRODUCT_USE(dateFrom, dateTo), {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch product usage');
      const data = await response.json();
      console.log('[ManagerDashboard] Product usage data:', data.length, 'items');
      setProductUseData(data);
      setActiveReport('productuse');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch product usage');
      console.error('[ManagerDashboard] Error fetching product usage:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetches top-selling items for the selected date range.
   * Populates the Top Items report and switches the active report view.
   */
  const fetchTopItems = async () => {
    console.log('[ManagerDashboard] Fetching top items...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.TOP_ITEMS(dateFrom, dateTo), {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch top items');
      const data = await response.json();
      console.log('[ManagerDashboard] Top items data:', data.length, 'items');
      setTopItemsData(data);
      setActiveReport('topitems');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch top items');
      console.error('[ManagerDashboard] Error fetching top items:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchZReport = async () => {
    console.log('[ManagerDashboard] Fetching Z-Report...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.ZREPORT, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch Z-Report');
      const data = await response.json();
      console.log('[ManagerDashboard] Z-Report data:', data);
      setZReportData(data);
      setActiveReport('zreport');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch Z-Report');
      console.error('[ManagerDashboard] Error fetching Z-Report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetches aggregated cash totals grouped by employee for today.
   * Populates the Cash Totals report and switches the active report view.
   */
  const fetchCashTotals = async () => {

    console.log('[ManagerDashboard] Fetching Cash Totals...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.CASH_TOTALS, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch Cash Totals');
      const data = await response.json();
      console.log('[ManagerDashboard] Cash Totals data:', data);
      setCashTotalsData(data);
      setActiveReport('cash');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch Cash Totals');
      console.error('[ManagerDashboard] Error fetching Cash Totals:', err);
    } finally {
      setIsLoading(false);
    }

  }

  const fetchRestockReport = async () => {
    console.log('[ManagerDashboard] Fetching restock report...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.RESTOCK_REPORT, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch restock report');
      const data = await response.json();
      console.log('[ManagerDashboard] Restock report data:', data.length, 'items');
      setRestockReport(data);
      setShowRestockReportInInventory(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch restock report');
      console.error('[ManagerDashboard] Error fetching restock report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRecentOrders = async () => {
    console.log('[ManagerDashboard] Fetching recent orders...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authFetch(API_ENDPOINTS.ORDER.RECENT(100), {
        credentials: 'include',
      });

      console.log('[ManagerDashboard] Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[ManagerDashboard] Error response:', errorData);
        throw new Error(errorData.error || 'Failed to fetch recent orders');
      }

      const data = await response.json();
      console.log('[ManagerDashboard] Recent orders data:', data.length, 'orders');

      // Use shared transform function
      setRecentOrders(transformOrderData(data));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch recent orders';
      setError(errorMessage);
      console.error('[ManagerDashboard] Error fetching recent orders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // useEffect for fetching ingredients in ingredient editor
  useEffect(() => {
    const fetchIngredients = async () => {
      if (!showIngredientsDialog.id) return;

      try {
        const res = await authFetch(API_ENDPOINTS.MENU_ITEMS.INGREDIENTS(showIngredientsDialog.id), {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to fetch ingredients");
        const data = await res.json();
        setIngredients(
          data.length > 0
            ? data
            : [{ name: "", quantity: 0, unit: "", category: "", reorder_threshold: 0 }]
        );
      } catch (err) {
        console.error(err);
        setIngredients([{ name: "", quantity: 0, unit: "", category: "", reorder_threshold: 0 }]);
      }
    };

    if (showIngredientsDialog.open && showIngredientsDialog.id) {
      fetchIngredients();
    }
  }, [showIngredientsDialog.open, showIngredientsDialog.id]);

  // fetch all inventory items when Edit Ingredient dialog opens
  useEffect(() => {
    if (showIngredientsDialog.open) {
      authFetch(API_ENDPOINTS.INVENTORY.ALL, { credentials: "include" })
        .then((res) => res.json())
        .then((data) => setInventoryItems(data))
        .catch((err) => console.error("Failed to fetch inventory items:", err));
    }
  }, [showIngredientsDialog.open]);


  const fetchMenuItems = async () => {
    try {
      const res = await authFetch(API_ENDPOINTS.MENU_ITEMS.ALL, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch menu items");
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMenuItems(); // Refresh on mount
  }, []);

  const toggleInventoryAvailability = async (id: string) => {
    const currentAvailability = inventoryAvailability[id];
    const newAvailability = !currentAvailability;

    console.log('[ManagerDashboard] Toggling inventory availability:', { id, from: currentAvailability, to: newAvailability });

    // Optimistically update UI
    setInventoryAvailability((prev) => ({ ...prev, [id]: newAvailability }));

    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.UPDATE_INVENTORY_AVAILABILITY(id), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ availability: newAvailability }),
      });

      if (!response.ok) {
        throw new Error('Failed to update inventory availability');
      }

      const updatedItem = await response.json();
      console.log('[ManagerDashboard] Inventory availability updated successfully:', updatedItem);
      setSuccessMessage(`Inventory item "${updatedItem.name}" availability updated`);
    } catch (err) {
      console.error('[ManagerDashboard] Error updating inventory availability:', err);
      // Revert on error
      setInventoryAvailability((prev) => ({ ...prev, [id]: currentAvailability }));
      setError(err instanceof Error ? err.message : 'Failed to update inventory availability');
    }
  };

  const toggleMenuAvailability = async (id: string) => {
    const currentAvailability = menuAvailability[id] ?? true;
    const newAvailability = !currentAvailability;

    console.log('[ManagerDashboard] Toggle menu availability - START');
    console.log('[ManagerDashboard] Item ID:', id);
    console.log('[ManagerDashboard] Will change from', currentAvailability, 'to', newAvailability);

    // Optimistically update UI
    setMenuAvailability((prev) => ({ ...prev, [id]: newAvailability }));

    try {
      const url = API_ENDPOINTS.MANAGER.UPDATE_MENU_AVAILABILITY(id);
      console.log('[ManagerDashboard] Request URL:', url);

      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ availability: newAvailability }),
      });

      console.log('[ManagerDashboard] Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[ManagerDashboard] Error response text:', errorText);

        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText || 'Unknown error' };
        }

        throw new Error(errorData.error || `Server returned ${response.status}`);
      }

      const updatedItem = await response.json();
      console.log('[ManagerDashboard] Success! Updated item:', updatedItem);

      // Update products list
      setProducts(prev => prev.map(p =>
        p.id === id ? { ...p, availability: newAvailability } : p
      ));

      setSuccessMessage(`Menu item "${updatedItem.name}" availability updated to ${newAvailability ? 'Available' : 'Unavailable'}`);
    } catch (err) {
      console.error('[ManagerDashboard] ERROR in toggleMenuAvailability:', err);

      // Revert optimistic update on error
      setMenuAvailability((prev) => ({ ...prev, [id]: currentAvailability }));

      const errorMessage = err instanceof Error ? err.message : 'Failed to update menu item availability';
      setError(errorMessage);
    }
  };



  const getTodayOrders = () => {
    const today = getTodayString();
    return orders.filter((o) => o.timestamp.toISOString().split("T")[0] === today);
  };

  const generateHourlySales = () => {
    const hourly: { [hour: string]: { revenue: number; orders: number } } = {};
    for (let i = 8; i <= 23; i++) {
      const hour = `${String(i).padStart(2, "0")}:00`;
      hourly[hour] = { revenue: 0, orders: 0 };
    }
    getTodayOrders().forEach((o) => {
      const hour = `${String(o.timestamp.getHours()).padStart(2, "0")}:00`;
      if (hourly[hour]) {
        hourly[hour].revenue += o.total;
        hourly[hour].orders += 1;
      }
    });
    return Object.entries(hourly).map(([hour, data]) => ({ hour, revenue: data.revenue, orders: data.orders }));
  };

  const calculateDailyTotals = () => {
    const todayOrders = getTodayOrders();
    const totalRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
    const totalOrders = todayOrders.length;
    const totalItems = todayOrders.reduce((s, o) => s + o.items.reduce((acc, it) => acc + it.quantity, 0), 0);

    const categoryTotals: { [category: string]: number } = {};
    todayOrders.forEach((o) =>
      o.items.forEach((it) => {
        categoryTotals[it.product.category] =
          (categoryTotals[it.product.category] || 0) + it.product.price * it.quantity;
      })
    );

    return {
      totalRevenue,
      totalOrders,
      totalItems,
      categoryTotals,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
    };
  };

  const handleZReportRequest = async () => {
    // Check for unfinished orders before allowing Z-report
    try {
      const response = await authFetch(API_ENDPOINTS.ORDER.UNFINISHED, { credentials: "include" });
      if (!response.ok) {
        throw new Error("Failed to check order status");
      }
      const unfinishedOrders = await response.json();

      if (Array.isArray(unfinishedOrders) && unfinishedOrders.length > 0) {
        setError(`Cannot run Z-Report: ${unfinishedOrders.length} order${unfinishedOrders.length > 1 ? 's' : ''} still in progress. Please complete all orders first.`);
        return;
      }

      setShowZConfirm(true);
    } catch (err) {
      console.error("Error checking unfinished orders:", err);
      setError("Failed to check order status. Please try again.");
    }
  };
  const handleZReportConfirm = async () => {
    setShowZConfirm(false);
    await fetchZReport();
    setShowZReport(true);
  };
  const handleZReportClose = () => {
    setShowZReport(false);
    setZReportData([]);
    onResetDailySales?.();
  };

  const handleXReportOpen = async () => {
    await fetchXReport();
  };

  // helper/wrapper function for date input
  const formatDateInput = (value: string | undefined) => {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return formatDate(d); // existing func
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-background">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
            <h1>Panda Express Manager Dashboard</h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              {currentUser?.full_name ||
                currentUser?.email ||
                (currentUser?.employee_id != null ? String(currentUser.employee_id) : "")}
            </span>

            <Button variant="outline" onClick={onClose} className="h-11 min-w-[44px]">
              Close
            </Button>

            {onLogout && (
              <Button variant="outline" onClick={onLogout} className="h-11 min-w-[44px]">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            )}
          </div>
        </div>
      </header>

      <Tabs
        defaultValue="orders"
        className="w-full"
        onValueChange={(value) => {
          // Lazy load data when switching tabs
          if (value === "orders" && recentOrders.length === 0) {
            fetchRecentOrders();
          }
          if (value === "reports" && activeReport === 'orders') {
            setActiveReport('xreport');
          }
          if (value === "inventory" && inventory.length === 0) {
            fetchInventory();
          }
          if (value === "employees" && employees.length === 0) {
            fetchEmployees();
          }
        }}
      >
        <div>
          <div className="container mx-auto px-4 flex justify-center">
            <TabsList className="h-12 bg-muted gap-2 p-1 rounded-xl">
              <TabsTrigger value="orders" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <FileText className="w-4 h-4" />
                Orders
              </TabsTrigger>
              <TabsTrigger value="reports" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <FileText className="w-4 h-4" />
                Reports
              </TabsTrigger>
              <TabsTrigger value="menu" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <UtensilsCrossed className="w-4 h-4" />
                Menu
              </TabsTrigger>
              <TabsTrigger value="inventory" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Package className="w-4 h-4" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="employees" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Users className="w-4 h-4" />
                Employees
              </TabsTrigger>
              <TabsTrigger value="devices" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Monitor className="w-4 h-4" />
                Devices
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          {/* Global notification messages */}
          {/* Redundant error message */}
          {/* {error && (
            <div className="mb-4 bg-destructive/15 text-destructive px-4 py-3 rounded-md flex items-center justify-between">
              <span>{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError(null)}
                className="h-6 w-6 p-0"
              >
                ×
              </Button>
            </div>
          )} */}
          {successMessage && (
            <div className="mb-4 bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200 px-4 py-3 rounded-md flex items-center justify-between border border-green-200 dark:border-green-800">
              <span>{successMessage}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSuccessMessage(null)}
                className="h-6 w-6 p-0"
              >
                ×
              </Button>
            </div>
          )}

          <TabsContent value="orders" className="mt-0">
            <OrdersTab
              recentOrders={recentOrders}
              isLoading={isLoading}
              onFetchRecentOrders={fetchRecentOrders}
              userRole={currentUser?.role && ["admin", "manager", "cashier"].includes(currentUser.role) ? currentUser.role as "admin" | "manager" | "cashier" : undefined}
              onEditOrder={onEditOrder}
            />
          </TabsContent>

          <TabsContent value="reports" className="mt-0">
            <div className="space-y-6">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Label htmlFor="dateFrom" className="text-sm">From:</Label>
                  <Input
                    id="dateFrom"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-36 h-9 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="dateTo" className="text-sm">To:</Label>
                  <Input id="dateTo" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36 h-9 text-sm" />
                </div>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={fetchSalesByDay}
                  disabled={isLoading}
                >
                  Sales by Day
                </Button>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={fetchSalesByItem}
                  disabled={isLoading}
                >
                  Sales by Item
                </Button>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={fetchProductUse}
                  disabled={isLoading}
                >
                  Product Use
                </Button>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={fetchTopItems}
                  disabled={isLoading}
                >
                  Top Items
                </Button>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={handleXReportOpen}
                  disabled={isLoading}
                >
                  X-Report
                </Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={handleZReportRequest}>Z-Report</Button>

                <Button variant="outline" className="h-9 px-3 text-sm" onClick={fetchCashTotals}>Cash Totals</Button>

              </div>

              <Separator />

              {/* Dynamic Report Content */}
              <div>
                {activeReport === 'xreport' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>X-Report - Hourly Sales (Today)</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Current day sales report up to {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Hour</TableHead>
                              <TableHead className="text-right">Orders</TableHead>
                              <TableHead className="text-right">Revenue</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {xReportData.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                  No sales data for today
                                </TableCell>
                              </TableRow>
                            ) : (
                              <>
                                {xReportData.map((data) => (
                                  <TableRow key={data.hour}>
                                    <TableCell>{formatHour(Number(data.hour))}</TableCell>
                                    <TableCell className="text-right">{data.orders}</TableCell>
                                    <TableCell className="text-right">${Number(data.revenue).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                                <TableRow className="border-t-2 font-semibold">
                                  <TableCell>Total</TableCell>
                                  <TableCell className="text-right">
                                    {xReportData.reduce((sum, h) => sum + Number(h.orders), 0)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    ${xReportData.reduce((sum, h) => sum + Number(h.revenue), 0).toFixed(2)}
                                  </TableCell>
                                </TableRow>
                              </>
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                {activeReport === 'salesbyday' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Sales by Day Report</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Daily sales breakdown from {dateFrom} to {dateTo}
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Date</TableHead>
                              <TableHead className="text-right">Orders</TableHead>
                              <TableHead className="text-right">Revenue</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {salesByDay.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                  No sales data for this period
                                </TableCell>
                              </TableRow>
                            ) : (
                              <>
                                {salesByDay.map((data) => (
                                  <TableRow key={data.day}>
                                    {/* original: {new Date(data.day).toLocaleDateString()}, might be causing bug on render due to timezone conversion */}

                                    <TableCell>{new Date(data.day).toLocaleDateString("en-US", {
                                      timeZone: "UTC",
                                      month: "numeric",
                                      day: "numeric",
                                      year: "numeric",
                                    })}
                                    </TableCell>
                                    <TableCell className="text-right">{data.orders}</TableCell>
                                    <TableCell className="text-right">${Number(data.revenue).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                                <TableRow className="border-t-2 font-semibold">
                                  <TableCell>Total</TableCell>
                                  <TableCell className="text-right">
                                    {salesByDay.reduce((sum, d) => sum + Number(d.orders), 0)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    ${salesByDay.reduce((sum, d) => sum + Number(d.revenue), 0).toFixed(2)}
                                  </TableCell>
                                </TableRow>
                              </>
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                {activeReport === 'salesbyitem' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Sales by Item Report</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Item sales breakdown from {dateFrom} to {dateTo}
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Item ID</TableHead>
                              <TableHead>Item Name</TableHead>
                              <TableHead>Category</TableHead>
                              <TableHead className="text-right">Quantity Sold</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {salesByItem.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground">
                                  No sales data for this period
                                </TableCell>
                              </TableRow>
                            ) : (
                              <>
                                {salesByItem.map((item) => (
                                  <TableRow key={item.item_id}>
                                    <TableCell>{item.item_id}</TableCell>
                                    <TableCell>{item.item_name}</TableCell>
                                    <TableCell className="capitalize">{item.category}</TableCell>
                                    <TableCell className="text-right">{item.qty_sold}</TableCell>
                                  </TableRow>
                                ))}
                                <TableRow className="border-t-2 font-semibold">
                                  <TableCell colSpan={3}>Total Items Sold</TableCell>
                                  <TableCell className="text-right">
                                    {salesByItem.reduce((sum, item) => sum + Number(item.qty_sold), 0)}
                                  </TableCell>
                                </TableRow>
                              </>
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                {activeReport === 'restockreport' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Restock Report</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Items at or below reorder threshold
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>ID</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead className="text-right">Current Quantity</TableHead>
                              <TableHead>Unit</TableHead>
                              <TableHead className="text-right">Reorder Threshold</TableHead>
                              <TableHead className="text-right">Deficit</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {restockReport.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground">
                                  All inventory levels are adequate
                                </TableCell>
                              </TableRow>
                            ) : (
                              restockReport.map((item) => {
                                const deficit = item.reorder_threshold - item.quantity;
                                return (
                                  <TableRow key={item.id}>
                                    <TableCell>{item.id}</TableCell>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell className="text-right">
                                      <Badge variant={item.quantity === 0 ? "destructive" : "secondary"}>
                                        {item.quantity}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>{item.unit}</TableCell>
                                    <TableCell className="text-right">{item.reorder_threshold}</TableCell>
                                    <TableCell className="text-right">
                                      <Badge variant="outline" className="text-orange-600 border-orange-600">
                                        {deficit > 0 ? `+${deficit}` : deficit}
                                      </Badge>
                                    </TableCell>
                                  </TableRow>
                                );
                              })
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                {activeReport === 'restockhistory' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Restock History</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Complete history of inventory restocks
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Inventory ID</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead>Quantity</TableHead>
                              <TableHead>Unit</TableHead>
                              <TableHead>Timestamp</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {restockHistory.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={5} className="text-center text-muted-foreground">
                                  No restock history available
                                </TableCell>
                              </TableRow>
                            ) : (
                              restockHistory.map((item, index) => (
                                <TableRow key={index}>
                                  <TableCell>{item.inventory_id}</TableCell>
                                  <TableCell>{item.name}</TableCell>
                                  <TableCell>{item.quantity}</TableCell>
                                  <TableCell>{item.unit}</TableCell>
                                  <TableCell>{new Date(item.restock_timestamp).toLocaleString()}</TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}


                {activeReport === 'cash' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3> Cash Totals Per Employee (Today)</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Cash totals for the current day grouped by employee up to {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <ScrollArea className="h-[calc(100vh-320px)]">
                      {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Employee ID</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead className="text-right">Cash Tendered</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {cashTotalsData.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                  No cash orders tendered.
                                </TableCell>
                              </TableRow>
                            ) : (
                              <>
                                {cashTotalsData.map((data) => (
                                  <TableRow key={data.id}>
                                    <TableCell>{data.id}</TableCell>
                                    <TableCell>{data.name}</TableCell>
                                    <TableCell className="text-right">${Number(data.total_cash_received).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                                <TableRow className="border-t-2 font-semibold">
                                  <TableCell>Total Cash</TableCell>
                                  <TableCell>
                                    {}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    ${cashTotalsData.reduce((sum, h) => sum + Number(h.total_cash_received), 0).toFixed(2)}
                                  </TableCell>
                                </TableRow>
                              </>
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                <ProductUseDialog
                  isActive={activeReport === 'productuse'}
                  productUseData={productUseData}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  isLoading={isLoading}
                  onClose={() => setActiveReport('orders')}
                />

                <TopItemsDialog
                  isActive={activeReport === 'topitems'}
                  topItemsData={topItemsData}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  isLoading={isLoading}
                  onClose={() => setActiveReport('orders')}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="menu" className="mt-0">
            <MenuInventoryTab
              products={products}
              menuAvailability={menuAvailability}
              onAddItem={() => setShowAddDialog(true)}
              onDeleteItem={() => setShowDeleteDialog({open: true, id: null})}
              onEditItem={(item) => {
                setSelectedMenuItem(item);
                setMenuItemFormData({
                  name: item.name,
                  category: item.category,
                  price: String(item.price),
                  is_seasonal: item.is_seasonal || false,
                  is_premium: item.is_premium || false,
                  premium_charge: String(item.premium_charge || 1.50)
                });
                setShowEditMenuItemDialog(true);
              }}
              onEditIngredients={(itemId) => setShowIngredientsDialog({open: true, id: Number(itemId)})}
              onToggleMenuAvailability={toggleMenuAvailability}
            />
          </TabsContent>

          <TabsContent value="inventory" className="mt-0">
            <div className="space-y-4">
              {showRestockReportInInventory ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <h3>Restock Report</h3>
                    <Button variant="outline" size="sm" onClick={() => setShowRestockReportInInventory(false)}>
                      Back to Inventory
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Items at or below reorder threshold
                  </p>
                  <ScrollArea className="h-[calc(100vh-280px)]">
                    {isLoading ? (
                      <div className="flex items-center justify-center p-8">
                        <RefreshCw className="w-8 h-8 animate-spin" />
                      </div>
                    ) : restockReport.length === 0 ? (
                      <div className="flex items-center justify-center p-8 text-muted-foreground">
                        All inventory levels are adequate
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead className="text-right">Current Quantity</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead className="text-right">Reorder Threshold</TableHead>
                            <TableHead className="text-right">Deficit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {restockReport.map((item) => {
                            const deficit = item.reorder_threshold - item.quantity;
                            return (
                              <TableRow key={item.id}>
                                <TableCell>{item.id}</TableCell>
                                <TableCell>{item.name}</TableCell>
                                <TableCell className="text-right">
                                  <Badge variant={item.quantity === 0 ? "destructive" : "secondary"}>
                                    {item.quantity}
                                  </Badge>
                                </TableCell>
                                <TableCell>{item.unit}</TableCell>
                                <TableCell className="text-right">{item.reorder_threshold}</TableCell>
                                <TableCell className="text-right">
                                  <Badge variant="outline" className="text-orange-600 border-orange-600">
                                    {deficit > 0 ? `+${deficit}` : deficit}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </ScrollArea>
                </>
              ) : !showRestockHistoryInInventory ? (
                <>
                  <div className="flex gap-2 items-center">
                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={() => inventoryManagementRef.current?.openAddDialog()}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Item
                    </Button>
                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={fetchRestockReport}
                      disabled={isLoading}
                    >
                      Restock Report
                    </Button>
                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={fetchRestockHistory}
                      disabled={isLoading}
                    >
                      Restock History
                    </Button>

                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={() => setShowDeleteInventoryDialog({ open: true, id: null })}
                    >
                      Delete Item
                    </Button>

                    <span className="text-sm text-muted-foreground ml-auto">
                      {inventory.length} items
                    </span>
                  </div>

                  <InventoryManagement
                    ref={inventoryManagementRef}
                    inventory={inventory as InventoryItem[]}
                    onRefresh={fetchInventory}
                    onError={setError}
                    onSuccess={setSuccessMessage}
                  />

                  {error && (
                    <div className="bg-destructive/15 text-destructive px-4 py-2 rounded-md">
                      {error}
                    </div>
                  )}

                  <ScrollArea className="h-[calc(100vh-280px)]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead>Reorder Threshold</TableHead>
                          <TableHead>Availability</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inventory.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center text-muted-foreground">
                              {isLoading ? "Loading..." : "No inventory data"}
                            </TableCell>
                          </TableRow>
                        ) : (
                          inventory
                            .slice()
                            .sort((a, b) => a.id - b.id)
                            .map((item) => (
                              <TableRow key={item.id}>
                                <TableCell>{item.id}</TableCell>
                                <TableCell>{item.name}</TableCell>
                                <TableCell>{item.quantity}</TableCell>
                                <TableCell>{item.unit}</TableCell>
                                <TableCell>{item.reorder_threshold}</TableCell>
                                <TableCell>
                                  <SmallCheckbox
                                    checked={inventoryAvailability[item.id]}
                                    onCheckedChange={() => toggleInventoryAvailability(String(item.id))}
                                  />
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => inventoryManagementRef.current?.viewItem(item.id)}
                                    >
                                      <Eye className="w-4 h-4 mr-1" />
                                      View
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => inventoryManagementRef.current?.editItem(item as InventoryItem)}
                                    >
                                      <Edit className="w-4 h-4 mr-1" />
                                      Edit
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <h3>Restock History</h3>
                    <Button variant="outline" size="sm" onClick={() => setShowRestockHistoryInInventory(false)}>
                      Back to Inventory
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Complete history of inventory restocks
                  </p>
                  <ScrollArea className="h-[calc(100vh-280px)]">
                    {isLoading ? (
                      <div className="flex items-center justify-center p-8">
                        <RefreshCw className="w-8 h-8 animate-spin" />
                      </div>
                    ) : restockHistory.length === 0 ? (
                      <div className="flex items-center justify-center p-8 text-muted-foreground">
                        No restock history available
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Inventory ID</TableHead>
                            <TableHead>Inventory Item</TableHead>
                            <TableHead>Quantity</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead>Timestamp</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {restockHistory
                            .slice()
                            .sort((a, b) => new Date(b.restock_timestamp).getTime() - new Date(a.restock_timestamp).getTime())
                            .map((item, index) => (
                              <TableRow key={`${item.inventory_id}-${index}`}>
                                <TableCell>{item.inventory_id}</TableCell>
                                <TableCell>{item.name}</TableCell>
                                <TableCell>{item.quantity}</TableCell>
                                <TableCell>{item.unit}</TableCell>
                                <TableCell>
                                  {new Date(item.restock_timestamp).toLocaleString('en-US', {
                                    year: 'numeric',
                                    month: '2-digit',
                                    day: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    )}
                  </ScrollArea>
                </>
              )}
            </div>
          </TabsContent>

          <TabsContent value="employees" className="mt-0">
            <EmployeeManagementComponent
              employees={employees}
              isLoading={isLoading}
              error={error}
              currentUser={currentUser}
              onFetchEmployees={fetchEmployees}
              onSetError={setError}
              onSetSuccessMessage={setSuccessMessage}
            />
          </TabsContent>

          <TabsContent value="devices" className="mt-0">
            <DeviceManagement
              onError={setError}
              onSuccess={setSuccessMessage}
            />
          </TabsContent>
        </div>
      </Tabs>

      <ZReportDialog
        showZConfirm={showZConfirm}
        setShowZConfirm={setShowZConfirm}
        showZReport={showZReport}
        handleZReportClose={handleZReportClose}
        handleZReportConfirm={handleZReportConfirm}
        isLoading={isLoading}
        zReportData={zReportData}
      />

      {/* Menu item Dialogs */}
      {/* ---------------- Add Item ---------------- */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Menu Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Name</Label>
            <Input
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            />

            <Label>Category</Label>
            <Select
              value={newItem.category}
              onValueChange={(value) => setNewItem({ ...newItem, category: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="entree">Entree</SelectItem>
                <SelectItem value="side">Side</SelectItem>
                <SelectItem value="appetizer">Appetizer</SelectItem>
                <SelectItem value="drink">Drink</SelectItem>
              </SelectContent>
            </Select>

            <Label>Price</Label>
            <Input
              type="number"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
            />

            <Label>Image URL (optional)</Label>
            <Input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={newItem.image_url}
              onChange={(e) => setNewItem({ ...newItem, image_url: e.target.value })}
            />
            {newItem.image_url && (
              <div className="mt-2">
                <p className="text-sm text-muted-foreground mb-1">Preview:</p>
                <img
                  src={newItem.image_url}
                  alt="Preview"
                  className="w-32 h-32 object-cover rounded border"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <SmallCheckbox
                checked={newItem.is_seasonal}
                onCheckedChange={() =>
                  setNewItem({ ...newItem, is_seasonal: !newItem.is_seasonal })
                }
              />
              <Label>Seasonal Item</Label>
            </div>

            <div className="flex items-center gap-2">
              <SmallCheckbox
                checked={newItem.availability}
                onCheckedChange={() =>
                  setNewItem({ ...newItem, availability: !newItem.availability })
                }
              />
              <Label>Available</Label>
            </div>

            {newItem.category === 'entree' && (
              <>
                <div className="flex items-center justify-between">
                  <Label>Premium Item</Label>
                  <Switch
                    checked={newItem.is_premium}
                    onCheckedChange={(checked) => setNewItem({ ...newItem, is_premium: checked })}
                  />
                </div>
                {newItem.is_premium && (
                  <div>
                    <Label>Premium Charge ($)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={newItem.premium_charge}
                      onChange={(e) => setNewItem({ ...newItem, premium_charge: e.target.value })}
                    />
                  </div>
                )}
              </>
            )}

            <Button
              onClick={async () => {
                try {
                  const payload = {
                    ...newItem,
                    is_seasonal: newItem.is_seasonal,
                    is_premium: newItem.category === 'entree' ? newItem.is_premium : false,
                    premium_charge: newItem.category === 'entree' && newItem.is_premium ? parseFloat(newItem.premium_charge) : null,
                    image_url: newItem.image_url || undefined,
                  };

                  const res = await authFetch(API_ENDPOINTS.MENU_ITEMS.CREATE, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(payload),
                  });
                  if (!res.ok) throw new Error("Failed to add item");
                  const data = await res.json();

                  setShowAddDialog(false);

                  await fetchMenuItems();

                  // Automatically open ingredient editor for new item
                  setShowIngredientsDialog({ open: true, id: data.id });
                } catch (err) {
                  console.error(err);
                  alert("Error adding item");
                }
              }}
            >
              Add Item
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------------- Update Price ---------------- */}
      <Dialog
        open={showPriceDialog.open}
        onOpenChange={(o) => setShowPriceDialog({ open: o, id: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Price</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Menu Item ID</Label>
            <Input
              type="number"
              value={showPriceDialog.id || ""}
              onChange={(e) =>
                setShowPriceDialog({
                  ...showPriceDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <Label>New Price</Label>
            <Input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
            />

            <Button
              onClick={async () => {
                try {
                  const res = await fetch(
                    API_ENDPOINTS.MENU_ITEMS.UPDATE_PRICE(showPriceDialog.id!),
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ price: parseFloat(newPrice) }),
                    }
                  );
                  if (!res.ok) throw new Error("Failed to update price");
                  alert("Price updated successfully!");
                  await fetchMenuItems();
                  setShowPriceDialog({ open: false, id: null });
                } catch (err) {
                  console.error(err);
                  alert("Error updating price");
                }
              }}
            >
              Update
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------------- Delete Item ---------------- */}
      <Dialog open={showDeleteDialog.open} onOpenChange={(o) => setShowDeleteDialog({ open: o, id: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Menu Item</DialogTitle>
            <DialogDescription>Enter the menu item ID you want to delete.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Label>Menu Item ID</Label>
            <Input
              type="number"
              value={showDeleteDialog.id || ""}
              onChange={(e) =>
                setShowDeleteDialog({
                  ...showDeleteDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog({ open: false, id: null })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  try {
                    const res = await authFetch(API_ENDPOINTS.MENU_ITEMS.DELETE(showDeleteDialog.id!), {
                      method: "DELETE",
                      credentials: "include",
                    });
                    if (!res.ok) throw new Error("Failed to delete");
                    alert("Item deleted successfully");
                    await fetchMenuItems();
                    setShowDeleteDialog({ open: false, id: null });
                  } catch (err) {
                    console.error(err);
                    alert("Error deleting item");
                  }
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------------- Edit Ingredients ---------------- */}
      <Dialog
        open={showIngredientsDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setShowIngredientsDialog({ open: false, id: null });
            setIngredients([{ name: "", quantity: 0, unit: "", category: "", reorder_threshold: 0 }]);
            setDeletedIngredients([]);
          } else {
            setShowIngredientsDialog({ ...showIngredientsDialog, open });
          }
        }}

      >
        <DialogContent className="w-[98vw] sm:w-[95vw] max-w-none sm:max-w-[1900px] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Edit Ingredients</DialogTitle>
          </DialogHeader>

          {/* Menu Item ID Input */}
          {!showIngredientsDialog.id && (
            <div className="space-y-4 py-2">
              <Label className="text-base font-medium">Menu Item ID</Label>
              <Input
                type="number"
                placeholder="Enter menu item ID"
                value={tempId || ""}
                onChange={(e) => setTempId(Number(e.target.value))}
                className="text-base py-5"
              />
              <Button
                onClick={() =>
                  setShowIngredientsDialog({ ...showIngredientsDialog, id: tempId })
                }
                disabled={!tempId}
                className="text-base py-5"
              >
                Load Ingredients
              </Button>
            </div>
          )}

          {/* Ingredient List */}
          {showIngredientsDialog.id && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto mt-4 pr-2">
              {ingredients.map((ing, index) => {
                const inventoryMatch = inventoryItems.some((item) => item.name === ing.name);

                return (
                  <div
                    key={index}
                    className="grid grid-cols-12 gap-8 items-start border p-4 rounded-lg bg-gray-50"
                  >
                    {/*
                      Use only existing inventory items for ingredient selection.
                      Prevents menu items from referencing ingredients that are not tracked.
                    */}
                    {/* Name */}
                    <div className="flex flex-col gap-2 col-span-4">
                      <Label className="text-sm font-semibold">Name</Label>

                      <select
                        className="border rounded-md p-2 text-base"
                        value={ing.name || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          const selected = inventoryItems.find((item) => item.name === value);

                          if (selected) {
                            handleIngredientChange(index, "name", selected.name);
                            handleIngredientChange(index, "unit", selected.unit);
                            handleIngredientChange(index, "category", selected.category);
                            handleIngredientChange(index, "reorder_threshold", selected.reorder_threshold);
                          } else {
                            handleIngredientChange(index, "name", "");
                            handleIngredientChange(index, "unit", "");
                            handleIngredientChange(index, "category", "");
                            handleIngredientChange(index, "reorder_threshold", 0);
                          }
                        }}
                      >
                        <option value="">Select item...</option>
                        {!inventoryMatch && ing.name && (
                          <option value={ing.name} disabled>
                            {ing.name} (not in inventory)
                          </option>
                        )}
                        {inventoryItems.map((item) => (
                          <option key={item.id} value={item.name}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                      {!inventoryMatch && ing.name && (
                        <p className="text-sm text-red-600">
                          Ingredient must exist in inventory. Choose an existing item.
                        </p>
                      )}
                    </div>

                  {/* Quantity */}
                  <div className="flex flex-col gap-2 col-span-2">
                    <Label className="text-sm font-semibold">Quantity</Label>
                    <Input
                      placeholder="0"
                      type="number"
                      value={ing.quantity}
                      onChange={(e) =>
                        handleIngredientChange(index, "quantity", Number(e.target.value))
                      }
                      className="text-base py-2"
                    />
                  </div>

                  {/* Unit */}
                  <div className="flex flex-col gap-2 col-span-2">
                    <Label className="text-sm font-semibold">Unit</Label>
                    <Input
                      placeholder="e.g. lbs"
                      value={ing.unit || ""}
                      onChange={(e) =>
                        handleIngredientChange(index, "unit", e.target.value)
                      }
                      className="text-base py-2"
                    />
                  </div>

                  {/* Category */}
                  <div className="flex flex-col gap-2 col-span-2">
                    <Label className="text-sm font-semibold">Category</Label>
                    <Input
                      placeholder="e.g. protein"
                      value={ing.category || ""}
                      onChange={(e) =>
                        handleIngredientChange(index, "category", e.target.value)
                      }
                      className="text-base py-2"
                    />
                  </div>

                  {/* Reorder Threshold + Remove */}
                  <div className="flex flex-col gap-2 col-span-2">
                    <Label className="text-sm font-semibold">Reorder Thresh.</Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        className="flex-1 min-w-[80px] text-base py-2"
                        type="number"
                        placeholder="0"
                        value={ing.reorder_threshold || ""}
                        onChange={(e) =>
                          handleIngredientChange(
                            index,
                            "reorder_threshold",
                            Number(e.target.value)
                          )
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeIngredient(index)}
                        className="h-10 w-10"
                      >
                        ✕
                      </Button>
                    </div>

                  </div>
                </div>
              );
            })}

              <Button
                variant="outline"
                onClick={() =>
                  setIngredients([
                    ...ingredients,
                    {
                      name: "",
                      quantity: 0,
                      unit: "",
                      category: "",
                      reorder_threshold: 0,
                    },
                  ])
                }
                className="text-base py-5 w-full"
              >
                + Add Ingredient
              </Button>
            </div>
          )}

          {/* Save / Cancel */}
          {showIngredientsDialog.id && (
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setShowIngredientsDialog({ open: false, id: null })}
                className="text-base py-5 px-8"
              >
                Cancel
              </Button>
              <Button
                className="text-base py-5 px-8"
                onClick={async () => {
                  try {
                    const invalidIngredients = ingredients.filter(
                      (ing) =>
                        !ing.name ||
                        !inventoryItems.some((item) => item.name === ing.name)
                    );

                    if (invalidIngredients.length > 0) {
                      alert("All ingredients must be selected from existing inventory items.");
                      return;
                    }

                    const sanitizedDeletedIngredients = deletedIngredients.filter((ing) => ing.name);

                    // Combine existing and deleted ingredients (deleted ones set to quantity 0)
                    const finalIngredients = [
                      ...ingredients,
                      ...sanitizedDeletedIngredients.map(ing => ({ ...ing, quantity: 0 }))
                    ];

                    const res = await fetch(
                      API_ENDPOINTS.MENU_ITEMS.UPDATE_INGREDIENTS(showIngredientsDialog.id!),
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ ingredients: finalIngredients }),
                      }
                    );

                    if (!res.ok) throw new Error("Failed to save ingredients");

                    alert("Ingredients updated!");
                    await fetchMenuItems();
                    setShowIngredientsDialog({ open: false, id: null });
                    setDeletedIngredients([]); // clear after save
                  } catch (err) {
                    console.error(err);
                    alert("Error saving ingredients");
                  }
                }}
              >
                Save
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* More Inventory Dialogs */}
      {/* Update quantity dialog */}
      <Dialog open={showUpdateQtyDialog.open} onOpenChange={(o) => setShowUpdateQtyDialog({ open: o, id: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Inventory Quantity</DialogTitle>
            <DialogDescription>Enter the inventory item ID and new quantity.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Label>Inventory Item ID</Label>
            <Input
              type="number"
              placeholder="e.g. 5"
              value={showUpdateQtyDialog.id || ""}
              onChange={(e) =>
                setShowUpdateQtyDialog({ ...showUpdateQtyDialog, id: Number(e.target.value) })
              }
            />

            <Label>New Quantity</Label>
            <Input
              type="number"
              placeholder="e.g. 120"
              value={newQuantity}
              onChange={(e) => setNewQuantity(Number(e.target.value))}
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUpdateQtyDialog({ open: false, id: null });
                  setNewQuantity("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    if (!showUpdateQtyDialog.id || newQuantity === "") {
                      alert("Please provide both ID and new quantity.");
                      return;
                    }

                    const res = await fetch(
                      `/api/inventory/${showUpdateQtyDialog.id}/quantity`,
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ quantity: newQuantity }),
                      }
                    );

                    if (!res.ok) throw new Error("Failed to update quantity");

                    alert("Quantity updated successfully!");
                    await fetchInventory(); // refresh the table

                    setShowUpdateQtyDialog({ open: false, id: null });
                    setNewQuantity("");
                  } catch (err) {
                    console.error(err);
                    alert("Error updating quantity");
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

                {/* Delete inventory item dialog */}
      <Dialog open={showDeleteInventoryDialog.open} onOpenChange={(o) => setShowDeleteInventoryDialog({ open: o, id: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Inventory Item</DialogTitle>
            <DialogDescription>Enter the inventory item ID to delete it.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Label>Inventory Item ID</Label>
            <Input
              type="number"
              placeholder="e.g. 5"
              value={showDeleteInventoryDialog.id || ""}
              onChange={(e) =>
                setShowDeleteInventoryDialog({
                  ...showDeleteInventoryDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteInventoryDialog({ open: false, id: null })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  try {
                    if (!showDeleteInventoryDialog.id) {
                      alert("Please enter an ID");
                      return;
                    }

                    const res = await authFetch(API_ENDPOINTS.INVENTORY.DELETE(showDeleteInventoryDialog.id), {
                      method: "DELETE",
                      credentials: "include",
                    });

                    if (!res.ok) throw new Error("Failed to delete item");

                    alert("Inventory item deleted successfully!");
                    await fetchInventory(); // refresh the table

                    setShowDeleteInventoryDialog({ open: false, id: null });
                  } catch (err) {
                    console.error(err);
                    alert("Error deleting inventory item");
                  }
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Menu Item Dialog - Full Modification */}
      <Dialog open={showEditMenuItemDialog} onOpenChange={setShowEditMenuItemDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Menu Item</DialogTitle>
            <DialogDescription>
              Update details for {selectedMenuItem?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-menu-name">Name</Label>
              <Input
                id="edit-menu-name"
                value={menuItemFormData.name}
                onChange={(e) => setMenuItemFormData({ ...menuItemFormData, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-menu-category">Category</Label>
              <Select
                value={menuItemFormData.category}
                onValueChange={(value) => setMenuItemFormData({ ...menuItemFormData, category: value })}
              >
                <SelectTrigger id="edit-menu-category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entree">Entree</SelectItem>
                  <SelectItem value="side">Side</SelectItem>
                  <SelectItem value="appetizer">Appetizer</SelectItem>
                  <SelectItem value="drink">Drink</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-menu-price">Price</Label>
              <Input
                id="edit-menu-price"
                type="number"
                step="0.01"
                value={menuItemFormData.price}
                onChange={(e) => setMenuItemFormData({ ...menuItemFormData, price: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-menu-seasonal">Seasonal Item</Label>
              <Switch
                id="edit-menu-seasonal"
                checked={menuItemFormData.is_seasonal}
                onCheckedChange={(checked) => setMenuItemFormData({ ...menuItemFormData, is_seasonal: checked })}
              />
            </div>
            {menuItemFormData.category === 'entree' && (
              <>
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-menu-premium">Premium Item</Label>
                  <Switch
                    id="edit-menu-premium"
                    checked={menuItemFormData.is_premium || false}
                    onCheckedChange={(checked) => setMenuItemFormData({ ...menuItemFormData, is_premium: checked })}
                  />
                </div>
                {menuItemFormData.is_premium && (
                  <div>
                    <Label htmlFor="edit-menu-premium-charge">Premium Charge ($)</Label>
                    <Input
                      id="edit-menu-premium-charge"
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={menuItemFormData.premium_charge}
                      onChange={(e) => setMenuItemFormData({ ...menuItemFormData, premium_charge: e.target.value })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditMenuItemDialog(false);
                setSelectedMenuItem(null);
                setMenuItemFormData({ name: "", category: "", price: "", is_seasonal: false, is_premium: false, premium_charge: "1.50" });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                try {
                  if (!selectedMenuItem) return;

                  const res = await authFetch(API_ENDPOINTS.MENU_ITEMS.UPDATE(selectedMenuItem.id), {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                      name: menuItemFormData.name,
                      category: menuItemFormData.category,
                      price: parseFloat(menuItemFormData.price),
                      is_seasonal: menuItemFormData.is_seasonal,
                      is_premium: menuItemFormData.category === 'entree' ? (menuItemFormData.is_premium || false) : false,
                      premium_charge: menuItemFormData.category === 'entree' && menuItemFormData.is_premium ? parseFloat(menuItemFormData.premium_charge || "1.50") : null,
                    }),
                  });

                  if (!res.ok) {
                    const error = await res.json();
                    throw new Error(error.error || "Failed to update menu item");
                  }

                  setSuccessMessage("Menu item updated successfully!");
                  await fetchMenuItems();
                  setShowEditMenuItemDialog(false);
                  setSelectedMenuItem(null);
                  setMenuItemFormData({ name: "", category: "", price: "", is_seasonal: false, is_premium: false, premium_charge: "1.50" });
                } catch (err) {
                  console.error(err);
                  setError(err instanceof Error ? err.message : "Error updating menu item");
                }
              }}
            >
              Update
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Employee Management Dialogs */}

    </div>
  );
}
