import { ComboSelection } from "@/components/ComboBuilder";
import { Product } from "@/components/ProductCard";
import { OrderDetails } from "@/components/CheckoutForm";

export interface CartItem {
  product: Product;
  quantity: number;
  comboSelections?: ComboSelection;
}

export interface Order {
  id: string;
  items: CartItem[];
  orderDetails: OrderDetails;
  timestamp: Date;
  total: number;
}

export interface User {
  user_id: number;
  employee_id: string | number;
  email: string;
  full_name: string;
  role: "admin" | "manager" | "cashier" | "cook";
}

export interface XReport {
  hour: number;
  orders: number;
  revenue: number;
}

export interface Inventory {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  reorder_threshold: number;
  availability: boolean;
}

export interface InventoryItem {
  id: number;
  name: string;
  quantity: number;
  category: string;
  unit: string;
  reorder_threshold: number;
  availability: boolean;
}

export interface RestockHistory {
  inventory_id: number;
  name: string;
  quantity: number;
  unit: string;
  restock_timestamp: string;
}

export interface InventoryRestock {
  id: number;
  inventory_id: number;
  quantity: number;
  restock_timestamp: string;
}

export interface Employee {
  id: number;
  name: string;
  role: string;
  password: string;
}

export interface Kiosk {
  id: number;
  name: string;
  location: string | null;
  status: "active" | "locked" | "maintenance" | "offline";
  last_ping: string;
  created_at: string;
  updated_at: string;
}

export interface SalesByDay {
  day: string;
  revenue: string;
  orders: number;
}

export interface SalesByItem {
  item_id: number;
  item_name: string;
  category: string;
  qty_sold: number;
}

export interface ProductUse {
  id: number;
  name: string;
  category: string;
  unit: string;
  quantity_used: number;
  quantity_left: number;
  needs_restock: string;
}

export interface TopItems {
  name: string;
  quantity: number;
}

export interface CashTotals {
  id: number;
  name: string;
  total_cash_received: number;
}

export type Ingredient = {
  name: string;
  quantity: number;
  unit?: string;
  category?: string;
  reorder_threshold?: number;
};

export type { Product, ComboSelection, OrderDetails };
