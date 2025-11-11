import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { SmallCheckbox } from "./SmallCheckbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "./ui/dialog";
import { LogOut, FileText, UtensilsCrossed, Package, Users, RefreshCw } from "lucide-react";
import { Product } from "./ProductCard";
import pandaLogo from "../assets/panda-logo.svg";
import { User, XReport, Inventory, RestockHistory, Employee, SalesByDay, SalesByItem, InventoryItem, Ingredient, ProductUse, TopItems } from "../types";
import { API_ENDPOINTS } from "../config";
import { InventoryManagement, InventoryManagementHandle } from "./InventoryManagement";
import { Plus } from "lucide-react";

interface CartItem {
  product: Product;
  quantity: number;
}

interface Order {
  id: string;
  items: CartItem[];
  orderDetails: {
    name: string;
    email: string;
    phone: string;
    address: string;
    deliveryMethod: string;
    notes: string;
  };
  timestamp: Date;
  total: number;
}

interface ManagerDashboardProps {
  orders: Order[];
  products: Product[];
  onClose: () => void;
  onResetDailySales?: () => void;
  onLogout?: () => void;
  currentUser?: User | null;
}

export function ManagerDashboard({
  orders,
  products: initialProducts,
  onClose,
  onResetDailySales,
  onLogout,
  currentUser,
}: ManagerDashboardProps) {
  // to make item table/lists reactive and update after every dialog
  const [products, setProducts] = useState<Product[]>(initialProducts);

  // Calculate default dates: one month ago to today
  const today = new Date();
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(today.getMonth() - 1);

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const [dateFrom, setDateFrom] = useState(formatDate(oneMonthAgo));
  const [dateTo, setDateTo] = useState(formatDate(today));
  const [showZReport, setShowZReport] = useState(false);
  const [showZConfirm, setShowZConfirm] = useState(false);
  const [activeReport, setActiveReport] = useState<'orders' | 'xreport' | 'zreport' | 'salesbyday' | 'salesbyitem' | 'productuse' | 'topitems' | 'restockreport' | 'restockhistory'>('orders');
  const [showRestockHistoryInInventory, setShowRestockHistoryInInventory] = useState(false);
  const [showRestockReportInInventory, setShowRestockReportInInventory] = useState(false);

  // Ref for inventory management
  const inventoryManagementRef = useRef<InventoryManagementHandle>(null);

  // API Data States
  const [xReportData, setXReportData] = useState<XReport[]>([]);
  const [zReportData, setZReportData] = useState<XReport[]>([]);
  const [productUseData, setProductUseData] = useState<ProductUse[]>([]);
  const [topItemsData, setTopItemsData] = useState<TopItems[]>([]);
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

  //////// Menu Item buttons API integration ////////
  // Menu Item dialog management
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showPriceDialog, setShowPriceDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteDialog, setShowDeleteDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showIngredientsDialog, setShowIngredientsDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  // Form fields
  const [newItem, setNewItem] = useState({name:"", category:"", price:"", availability:true});
  const [newPrice, setNewPrice] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([
  { name: "", quantity: 0, unit: "", category: "", reorder_threshold: 0 },
]);
  const [tempId, setTempId] = useState<number | null>(null); // for ingredient editor menu item ID

  const [inventoryItems, setInventoryItems] = useState<
    { id: number; name: string; unit: string; category: string; reorder_threshold: number }[]
  >([]);

  const [customNameIndices, setCustomNameIndices] = useState<number[]>([]);
  const [deletedIngredients, setDeletedIngredients] = useState<Ingredient[]>([]);

  // Inventory Dialog Management
  const [showUpdateQtyDialog, setShowUpdateQtyDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteInventoryDialog, setShowDeleteInventoryDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });

  // Employee Dialog Management
  const [showAddEmployeeDialog, setShowAddEmployeeDialog] = useState(false);
  const [showUpdateRoleDialog, setShowUpdateRoleDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteEmployeeDialog, setShowDeleteEmployeeDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });

  // Employee Form fields
  const [newEmployee, setNewEmployee] = useState({ name: "", role: "" });
  const [newRole, setNewRole] = useState("");

  // For quantity input field
  const [newQuantity, setNewQuantity] = useState<number | "">("");

  const addIngredient = () => setIngredients([...ingredients, { name: "", quantity: 0 }]);
  const removeIngredient = (i: number) => {
    setDeletedIngredients(prev => [...prev, ingredients[i]]); // track it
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
    // Fetch recent orders since reports tab is default
    fetchRecentOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchXReport = async () => {
    console.log('[ManagerDashboard] Fetching X-Report...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ENDPOINTS.MANAGER.XREPORT, {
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
      const response = await fetch(API_ENDPOINTS.INVENTORY.ALL, {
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
      const response = await fetch(API_ENDPOINTS.INVENTORY.RESTOCK_HISTORY(100), {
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
      const response = await fetch(API_ENDPOINTS.MANAGER.EMPLOYEES, {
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
      const response = await fetch(API_ENDPOINTS.MANAGER.SALES_BY_DAY(dateFrom, dateTo), {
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
      // Convert date strings to timestamps for the API
      const startTime = `${dateFrom}T00:00:00`;
      const endTime = `${dateTo}T23:59:59`;

      const response = await fetch(API_ENDPOINTS.MANAGER.SALES_BY_ITEM(startTime, endTime), {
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
      // Convert date strings to timestamps for the API
      const startTime = `${dateFrom}T00:00:00`;
      const endTime = `${dateTo}T23:59:59`;

      const response = await fetch(API_ENDPOINTS.MANAGER.PRODUCT_USE(startTime, endTime), {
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

  const fetchTopItems = async () => {
    console.log('[ManagerDashboard] Fetching top items...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ENDPOINTS.MANAGER.TOP_ITEMS(dateFrom, dateTo), {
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
      const response = await fetch(API_ENDPOINTS.MANAGER.ZREPORT, {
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

  const fetchRestockReport = async () => {
    console.log('[ManagerDashboard] Fetching restock report...');
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ENDPOINTS.MANAGER.RESTOCK_REPORT, {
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
      const response = await fetch(API_ENDPOINTS.ORDER.RECENT(100), {
        credentials: 'include',
      });

      console.log('[ManagerDashboard] Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[ManagerDashboard] Error response:', errorData);
        throw new Error(errorData.error || 'Failed to fetch recent orders');
      }

      const data = await response.json();
      console.log('[ManagerDashboard] Recent orders data:', data);
      console.log('[ManagerDashboard] Number of orders:', data.length);

      // Transform the data to match the Order interface
      const transformedOrders = data.map((order: any) => {
        console.log('[ManagerDashboard] Processing order:', order);
        return {
          id: order.id,
          items: [], // Items are in separate table, we'll just show summary
          orderDetails: {
            name: `Employee #${order.employee_id}`,
            email: '',
            phone: '',
            address: '',
            deliveryMethod: order.order_type === 1 ? 'dine-in' : order.order_type === 2 ? 'to-go' : 'online',
            notes: order.order_status || '',
          },
          timestamp: new Date(order.order_timestamp),
          total: parseFloat(order.total_price) || 0,
        };
      });

      console.log('[ManagerDashboard] Transformed orders:', transformedOrders);
      setRecentOrders(transformedOrders);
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
        const res = await fetch(`/api/menu-items/${showIngredientsDialog.id}/ingredients`);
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
      fetch("/api/inventory") // adjust endpoint if needed
        .then((res) => res.json())
        .then((data) => setInventoryItems(data))
        .catch((err) => console.error("Failed to fetch inventory items:", err));
    }
  }, [showIngredientsDialog.open]);


  const fetchMenuItems = async () => {
    try {
      const res = await fetch("/api/menu-items");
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

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12:00 AM';
    if (hour < 12) return `${hour}:00 AM`;
    if (hour === 12) return '12:00 PM';
    return `${hour - 12}:00 PM`;
  };

  const toggleInventoryAvailability = async (id: string) => {
    const currentAvailability = inventoryAvailability[id];
    const newAvailability = !currentAvailability;

    console.log('[ManagerDashboard] Toggling inventory availability:', { id, from: currentAvailability, to: newAvailability });

    // Optimistically update UI
    setInventoryAvailability((prev) => ({ ...prev, [id]: newAvailability }));

    try {
      const response = await fetch(API_ENDPOINTS.MANAGER.UPDATE_INVENTORY_AVAILABILITY(id), {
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
    try {
      console.log('[ManagerDashboard] Toggle menu availability - START');
      console.log('[ManagerDashboard] Item ID:', id);
      console.log('[ManagerDashboard] Current availability state:', menuAvailability[id]);

      const currentAvailability = menuAvailability[id] ?? true;
      const newAvailability = !currentAvailability;

      console.log('[ManagerDashboard] Will change from', currentAvailability, 'to', newAvailability);

      // Optimistically update UI
      setMenuAvailability((prev) => ({ ...prev, [id]: newAvailability }));

      const url = API_ENDPOINTS.MANAGER.UPDATE_MENU_AVAILABILITY(id);
      console.log('[ManagerDashboard] Request URL:', url);
      console.log('[ManagerDashboard] Request body:', { availability: newAvailability });

      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ availability: newAvailability }),
      });

      console.log('[ManagerDashboard] Response status:', response.status);
      console.log('[ManagerDashboard] Response ok:', response.ok);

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
      console.error('[ManagerDashboard] Error stack:', err instanceof Error ? err.stack : 'N/A');

      // Revert optimistic update on error
      const currentAvailability = menuAvailability[id] ?? true;
      setMenuAvailability((prev) => ({ ...prev, [id]: currentAvailability }));

      const errorMessage = err instanceof Error ? err.message : 'Failed to update menu item availability';
      setError(errorMessage);
    }
  };

  const getTodayString = () => new Date().toISOString().split("T")[0];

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

  const handleZReportRequest = () => setShowZConfirm(true);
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
            </TabsList>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          {/* Global notification messages */}
          {error && (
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
          )}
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
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3>Recent Orders (Last 100)</h3>
                <Button variant="outline" size="sm" onClick={fetchRecentOrders} disabled={isLoading}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
              <ScrollArea className="h-[calc(100vh-260px)]">
                {isLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <RefreshCw className="w-8 h-8 animate-spin" />
                  </div>
                ) : recentOrders.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-muted-foreground">
                    No orders yet
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentOrders.map((order) => (
                      <div key={order.id} className="border rounded-lg p-4 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4>Order #{order.id}</h4>
                            <p className="text-muted-foreground">{order.timestamp.toLocaleString()}</p>
                          </div>
                          <Badge>{order.orderDetails.deliveryMethod}</Badge>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-muted-foreground">Placed By</p>
                            <p>{order.orderDetails.name}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Status</p>
                            <p className="capitalize">{order.orderDetails.notes}</p>
                          </div>
                        </div>

                        <div className="flex justify-between border-t pt-2">
                          <span className="font-semibold">Total</span>
                          <span className="font-semibold">${order.total.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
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
                                    <TableCell>{new Date(data.day).toLocaleDateString()}</TableCell>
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

                {activeReport === 'productuse' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Product Usage Report</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Ingredient usage breakdown from {dateFrom} to {dateTo}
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
                              <TableHead>Ingredient Name</TableHead>
                              <TableHead>Category</TableHead>
                              <TableHead>Unit</TableHead>
                              <TableHead className="text-right">Qty Used</TableHead>
                              <TableHead className="text-right">Qty Left</TableHead>
                              <TableHead>Needs Restock</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {productUseData.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={7} className="text-center text-muted-foreground">
                                  No product usage data for this period
                                </TableCell>
                              </TableRow>
                            ) : (
                              productUseData.map((item) => (
                                <TableRow key={item.id}>
                                  <TableCell>{item.id}</TableCell>
                                  <TableCell>{item.name}</TableCell>
                                  <TableCell className="capitalize">{item.category}</TableCell>
                                  <TableCell>{item.unit}</TableCell>
                                  <TableCell className="text-right">{item.quantity_used}</TableCell>
                                  <TableCell className="text-right">{item.quantity_left}</TableCell>
                                  <TableCell>
                                    <Badge variant={item.needs_restock === 'YES' ? 'destructive' : 'secondary'}>
                                      {item.needs_restock}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}

                {activeReport === 'topitems' && (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3>Top Selling Items</h3>
                      <Button variant="outline" size="sm" onClick={() => setActiveReport('orders')}>
                        Close Report
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Top 50 best-selling items from {dateFrom} to {dateTo}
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
                              <TableHead>Rank</TableHead>
                              <TableHead>Item Name</TableHead>
                              <TableHead className="text-right">Quantity Sold</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {topItemsData.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                  No sales data for this period
                                </TableCell>
                              </TableRow>
                            ) : (
                              topItemsData.map((item, index) => (
                                <TableRow key={index}>
                                  <TableCell>
                                    <Badge variant={index < 3 ? 'default' : 'outline'}>
                                      #{index + 1}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>{item.name}</TableCell>
                                  <TableCell className="text-right">{item.quantity}</TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="menu" className="mt-0">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowAddDialog(true)}>Add Item</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowPriceDialog({open: true, id: null})}>Update Price</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowDeleteDialog({open: true, id: null})}>Delete Item</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowIngredientsDialog({open: true, id: null})}>Edit Ingredients</Button>
              </div>

              <ScrollArea className="h-[calc(100vh-280px)]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>id</TableHead>
                      <TableHead>name</TableHead>
                      <TableHead>category</TableHead>
                      <TableHead>price</TableHead>
                      <TableHead>availability</TableHead>
                      <TableHead>start_date</TableHead>
                      <TableHead>end_date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products
                      .slice()
                      .sort((a, b) => Number(a.id) - Number(b.id))
                      .map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.id}</TableCell>
                          <TableCell>{item.name}</TableCell>
                          <TableCell className="capitalize">{item.category}</TableCell>
                          <TableCell>{Number(item.price).toFixed(2)}</TableCell>
                          <TableCell>
                            <SmallCheckbox
                              checked={menuAvailability[item.id]}
                              onCheckedChange={() => toggleMenuAvailability(item.id)}
                            />
                          </TableCell>
                          <TableCell>2000-01-01</TableCell>
                          <TableCell>9999-12-31</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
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
                  <div className="flex gap-2">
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
                      onClick={() => setShowUpdateQtyDialog({ open: true, id: null })}
                    >
                      Update Quantity
                    </Button>

                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={() => setShowDeleteInventoryDialog({ open: true, id: null })}
                    >
                      Delete Item
                    </Button>

                    <Button
                      variant="outline"
                      className="h-9 px-3 text-sm"
                      onClick={fetchInventory}
                      disabled={isLoading}
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </div>

                  <InventoryManagement
                    ref={inventoryManagementRef}
                    inventory={inventory as InventoryItem[]}
                    onRefresh={fetchInventory}
                    onError={setError}
                    onSuccess={setSuccessMessage}
                  />

                  {successMessage && (
                    <div className="bg-green-500/15 text-green-600 px-4 py-2 rounded-md mb-4">
                      {successMessage}
                    </div>
                  )}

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
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inventory.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-muted-foreground">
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
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowAddEmployeeDialog(true)}>Add Employee</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowUpdateRoleDialog({ open: true, id: null })}>Update Role</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowDeleteEmployeeDialog({ open: true, id: null })}>Delete Employee</Button>
                <Button
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={fetchEmployees}
                  disabled={isLoading}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
              </div>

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
                      <TableHead>Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employees.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                          {isLoading ? "Loading..." : "No employees data"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      employees.map((employee) => (
                        <TableRow key={employee.id}>
                          <TableCell>{employee.id}</TableCell>
                          <TableCell>{employee.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{employee.role}</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      {/* Z-Report Confirmation */}
      <AlertDialog open={showZConfirm} onOpenChange={setShowZConfirm}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Z-Report</AlertDialogTitle>
            <AlertDialogDescription>
              The Z-Report resets all daily totals to zero. Run only when closing for the day.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleZReportConfirm}>Run Z-Report</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Z-Report Dialog */}
      <Dialog open={showZReport} onOpenChange={handleZReportClose}>
        <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="px-6 pt-6 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl">Z-Report - End of Day ({getTodayString()})</DialogTitle>
              <DialogDescription className="text-base">Final daily sales report. Closing will reset totals.</DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto px-6 min-h-0">
            <div className="space-y-6 py-4">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <RefreshCw className="w-8 h-8 animate-spin" />
                </div>
              ) : zReportData.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">
                  No sales data for today
                </div>
              ) : (
                <>
                  {/* Summary row (hour === 999) */}
                  {(() => {
                    const summaryRow = zReportData.find(row => Number(row.hour) === 999);
                    const hourlyRows = zReportData.filter(row => Number(row.hour) !== 999);

                    return (
                      <>
                        {summaryRow && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="border rounded-lg p-4">
                              <p className="text-muted-foreground text-sm">Total Orders</p>
                              <p className="text-2xl">{summaryRow.orders}</p>
                            </div>
                            <div className="border rounded-lg p-4">
                              <p className="text-muted-foreground text-sm">Total Revenue</p>
                              <p className="text-2xl">${Number(summaryRow.revenue).toFixed(2)}</p>
                            </div>
                          </div>
                        )}

                        <Separator />

                        <div>
                          <h4 className="mb-3">Hourly Breakdown</h4>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Hour</TableHead>
                                <TableHead className="text-right">Orders</TableHead>
                                <TableHead className="text-right">Revenue</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {hourlyRows.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                                    No hourly data
                                  </TableCell>
                                </TableRow>
                              ) : (
                                hourlyRows.map((data) => (
                                  <TableRow key={data.hour}>
                                    <TableCell>{formatHour(Number(data.hour))}</TableCell>
                                    <TableCell className="text-right">{data.orders}</TableCell>
                                    <TableCell className="text-right">${Number(data.revenue).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
            <Input
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
            />

            <Label>Price</Label>
            <Input
              type="number"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
            />

            <div className="flex items-center gap-2">
              <SmallCheckbox
                checked={newItem.availability}
                onCheckedChange={() =>
                  setNewItem({ ...newItem, availability: !newItem.availability })
                }
              />
              <Label>Available</Label>
            </div>

            <Button
              onClick={async () => {
                try {
                  const res = await fetch("/api/menu-items/", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newItem),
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
                    `/api/menu-items/${showPriceDialog.id}/price`,
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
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
                    const res = await fetch(`/api/menu-items/${showDeleteDialog.id}`, {
                      method: "DELETE",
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Ingredients</DialogTitle>
          </DialogHeader>

          {/* Menu Item ID Input */}
          {!showIngredientsDialog.id && (
            <div className="space-y-3">
              <Label>Menu Item ID</Label>
              <Input
                type="number"
                placeholder="Enter menu item ID"
                value={tempId || ""}
                onChange={(e) => setTempId(Number(e.target.value))}
              />
              <Button
                onClick={() =>
                  setShowIngredientsDialog({ ...showIngredientsDialog, id: tempId })
                }
                disabled={!tempId}
              >
                Load Ingredients
              </Button>
            </div>
          )}

          {/* Ingredient List */}
          {showIngredientsDialog.id && (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto mt-3 pr-2">
              {ingredients.map((ing, index) => (
                <div
                  key={index}
                  className="grid grid-cols-5 gap-2 items-center border p-2 rounded-lg"
                >
                  {/* Name */}
                  <div className="flex flex-col">
                    <Label>Name</Label>

                    {/* If in New Item mode, show regular input */}
                    {customNameIndices.includes(index) ? (
                      <div className="relative">
                        <Input
                          placeholder="Enter new item name"
                          value={ing.name}
                          onChange={(e) => handleIngredientChange(index, "name", e.target.value)}
                          className="pr-8" // add space for the button
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCustomNameIndices(customNameIndices.filter((i) => i !== index))
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          title="Switch to existing item"
                        >
                          🔁
                        </button>
                      </div>
                    ) : (
                      <select
                        className="border rounded-md p-2"
                        value={ing.name || ""}
                        onChange={(e) => {
                          const value = e.target.value;

                          if (value === "new") {
                            // Switch to custom name input mode
                            setCustomNameIndices([...customNameIndices, index]);
                            handleIngredientChange(index, "name", "");
                            handleIngredientChange(index, "unit", "");
                            handleIngredientChange(index, "category", "");
                            handleIngredientChange(index, "reorder_threshold", 0);
                          } else {
                            // Find the selected item and auto-fill its fields
                            const selected = inventoryItems.find((item) => item.name === value);
                            if (selected) {
                              handleIngredientChange(index, "name", selected.name);
                              handleIngredientChange(index, "unit", selected.unit);
                              handleIngredientChange(index, "category", selected.category);
                              handleIngredientChange(index, "reorder_threshold", selected.reorder_threshold);
                            }
                          }
                        }}
                      >
                        <option value="">Select item...</option>
                        {inventoryItems.map((item) => (
                          <option key={item.id} value={item.name}>
                            {item.name}
                          </option>
                        ))}
                        <option value="new">➕ New item...</option>
                      </select>
                    )}
                  </div>


                  {/* Quantity */}
                  <div className="flex flex-col">
                    <Label>Quantity</Label>
                    <Input
                      placeholder="Quantity"
                      type="number"
                      value={ing.quantity}
                      onChange={(e) =>
                        handleIngredientChange(index, "quantity", Number(e.target.value))
                      }
                    />
                  </div>

                  {/* Unit */}
                  <div className="flex flex-col">
                    <Label>Unit</Label>
                    <Input
                      placeholder="e.g. lbs, pcs"
                      value={ing.unit || ""}
                      onChange={(e) =>
                        handleIngredientChange(index, "unit", e.target.value)
                      }
                    />
                  </div>

                  {/* Category */}
                  <div className="flex flex-col">
                    <Label>Category</Label>
                    <Input
                      placeholder="e.g. protein"
                      value={ing.category || ""}
                      onChange={(e) =>
                        handleIngredientChange(index, "category", e.target.value)
                      }
                    />
                  </div>

                  {/* Reorder Threshold + Remove */}
                  <div className="flex flex-col">
                    <Label>Reorder Thresh.</Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        className="flex-1 min-w-[80px]"
                        type="number"
                        placeholder="Threshold"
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
                      >
                        ✕
                      </Button>
                    </div>

                  </div>
                </div>
              ))}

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
              >
                + Add Ingredient
              </Button>
            </div>
          )}

          {/* Save / Cancel */}
          {showIngredientsDialog.id && (
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setShowIngredientsDialog({ open: false, id: null })}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    // Combine existing and deleted ingredients (deleted ones set to quantity 0)
                    const finalIngredients = [
                      ...ingredients,
                      ...deletedIngredients.map(ing => ({ ...ing, quantity: 0 }))
                    ];

                    const res = await fetch(
                      `/api/menu-items/${showIngredientsDialog.id}/ingredients`,
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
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

                    const res = await fetch(`/api/inventory/${showDeleteInventoryDialog.id}`, {
                      method: "DELETE",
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

      {/* Employee Management Dialogs */}
      {/* Add Employee Dialog */}
      <Dialog open={showAddEmployeeDialog} onOpenChange={setShowAddEmployeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
            <DialogDescription>Create a new employee account</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Name</Label>
            <Input
              placeholder="Employee full name"
              value={newEmployee.name}
              onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
            />

            <Label>Role</Label>
            <Input
              placeholder="e.g., manager, cashier"
              value={newEmployee.role}
              onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddEmployeeDialog(false);
                  setNewEmployee({ name: "", role: "" });
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    if (!newEmployee.name || !newEmployee.role) {
                      setError("Please provide both name and role");
                      return;
                    }

                    const res = await fetch(API_ENDPOINTS.MANAGER.INSERT_EMPLOYEE, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify(newEmployee),
                    });

                    if (!res.ok) throw new Error("Failed to add employee");

                    setSuccessMessage("Employee added successfully!");
                    await fetchEmployees();
                    setShowAddEmployeeDialog(false);
                    setNewEmployee({ name: "", role: "" });
                  } catch (err) {
                    console.error(err);
                    setError(err instanceof Error ? err.message : "Error adding employee");
                  }
                }}
              >
                Add Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Role Dialog */}
      <Dialog
        open={showUpdateRoleDialog.open}
        onOpenChange={(o) => setShowUpdateRoleDialog({ open: o, id: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Employee Role</DialogTitle>
            <DialogDescription>Change the role of an existing employee</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Employee ID</Label>
            <Input
              type="number"
              placeholder="e.g., 12345"
              value={showUpdateRoleDialog.id || ""}
              onChange={(e) =>
                setShowUpdateRoleDialog({
                  ...showUpdateRoleDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <Label>New Role</Label>
            <Input
              placeholder="e.g., manager, cashier"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUpdateRoleDialog({ open: false, id: null });
                  setNewRole("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    if (!showUpdateRoleDialog.id || !newRole) {
                      setError("Please provide both employee ID and new role");
                      return;
                    }

                    const res = await fetch(
                      API_ENDPOINTS.MANAGER.UPDATE_EMPLOYEE_ROLE(showUpdateRoleDialog.id),
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ role: newRole }),
                      }
                    );

                    if (!res.ok) throw new Error("Failed to update role");

                    setSuccessMessage("Employee role updated successfully!");
                    await fetchEmployees();
                    setShowUpdateRoleDialog({ open: false, id: null });
                    setNewRole("");
                  } catch (err) {
                    console.error(err);
                    setError(err instanceof Error ? err.message : "Error updating role");
                  }
                }}
              >
                Update Role
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Employee Dialog */}
      <Dialog
        open={showDeleteEmployeeDialog.open}
        onOpenChange={(o) => setShowDeleteEmployeeDialog({ open: o, id: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
            <DialogDescription>
              This will deactivate the employee account. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Employee ID</Label>
            <Input
              type="number"
              placeholder="e.g., 12345"
              value={showDeleteEmployeeDialog.id || ""}
              onChange={(e) =>
                setShowDeleteEmployeeDialog({
                  ...showDeleteEmployeeDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowDeleteEmployeeDialog({ open: false, id: null })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  try {
                    if (!showDeleteEmployeeDialog.id) {
                      setError("Please enter an employee ID");
                      return;
                    }

                    const res = await fetch(
                      API_ENDPOINTS.MANAGER.DELETE_EMPLOYEE(showDeleteEmployeeDialog.id),
                      {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ currId: currentUser?.employee_id }),
                      }
                    );

                    if (!res.ok) {
                      const errorData = await res.json();
                      throw new Error(errorData.error || "Failed to delete employee");
                    }

                    setSuccessMessage("Employee deleted successfully!");
                    await fetchEmployees();
                    setShowDeleteEmployeeDialog({ open: false, id: null });
                  } catch (err) {
                    console.error(err);
                    setError(err instanceof Error ? err.message : "Error deleting employee");
                  }
                }}
              >
                Delete Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>



    </div>
  );
}
