import { ComboSelection } from "@/components/ComboBuilder";
import { Product } from "@/components/ProductCard";
import { OrderDetails } from "@/components/CheckoutForm";

/**
 * Item stored in the shopping cart, optionally including combo customizations.
 */
export interface CartItem {
  /** Product being purchased. */
  product: Product;
  /** Quantity of the product in the cart. */
  quantity: number;
  /** Optional selected sides and entrees for combo items. */
  comboSelections?: ComboSelection;
  /** Whether this cart line is a reward (free) item. */
  isReward?: boolean;
  /** Identifier for the applied reward, e.g., 'bowl' or 'rangoon'. */
  rewardType?: "bowl" | "crab-rangoon";
}

/**
 * Customer order containing items and checkout metadata.
 */
export interface Order {
  /** Unique identifier for the order. */
  id: string;
  /** Collection of items included in the order. */
  items: CartItem[];
  /** Customer-provided contact and delivery details. */
  orderDetails: OrderDetails;
  /** Time the order was created. */
  timestamp: Date;
  /** Total price of the order including any fees. */
  total: number;
}

/**
 * Authenticated user allowed to access the application.
 */
export interface User {
  /** Numeric identifier of the user record. */
  user_id: number;
  /** Employee identifier shown within the business. */
  employee_id: string | number;
  /** Email address for account communications. */
  email: string;
  /** Full display name of the user. */
  full_name: string;
  /** Role assigned to the user for authorization checks. */
  role: "admin" | "manager" | "cashier" | "cook";
}

/**
 * Hourly summary report of orders and revenue.
 */
export interface XReport {
  /** Hour of the day represented by the row. */
  hour: number;
  /** Number of orders completed in the hour. */
  orders: number;
  /** Total revenue generated during the hour. */
  revenue: number;
}

/**
 * Inventory record for a stocked item.
 */
export interface Inventory {
  /** Unique identifier of the inventory entry. */
  id: number;
  /** Display name of the item. */
  name: string;
  /** Quantity currently on hand. */
  quantity: number;
  /** Unit of measurement used for the quantity. */
  unit: string;
  /** Threshold at which the item should be reordered. */
  reorder_threshold: number;
  /** Whether the item is currently available for use. */
  availability: boolean;
}

/**
 * Inventory item with category context used in the UI.
 */
export interface InventoryItem {
  /** Unique identifier of the inventory entry. */
  id: number;
  /** Display name of the item. */
  name: string;
  /** Quantity currently on hand. */
  quantity: number;
  /** Category grouping for filtering. */
  category: string;
  /** Unit of measurement used for the quantity. */
  unit: string;
  /** Threshold at which the item should be reordered. */
  reorder_threshold: number;
  /** Whether the item is currently available for use. */
  availability: boolean;
}

/**
 * Historical record of a restock event for an inventory item.
 */
export interface RestockHistory {
  /** Identifier of the inventory item that was restocked. */
  inventory_id: number;
  /** Name of the item being restocked. */
  name: string;
  /** Quantity added during the restock. */
  quantity: number;
  /** Unit of measurement for the quantity. */
  unit: string;
  /** Timestamp when the restock occurred. */
  restock_timestamp: string;
}

/**
 * Pending or completed restock transaction for inventory.
 */
export interface InventoryRestock {
  /** Unique identifier of the restock entry. */
  id: number;
  /** Identifier of the inventory item being restocked. */
  inventory_id: number;
  /** Quantity added back to inventory. */
  quantity: number;
  /** Timestamp of the restock transaction. */
  restock_timestamp: string;
}

/**
 * Employee record for staff members.
 */
export interface Employee {
  /** Unique identifier for the employee. */
  id: number;
  /** Employee's full name. */
  name: string;
  /** Job title or role. */
  role: string;
  /** 6-digit numeric PIN for login. */
  pin: string;
}

/**
 * Kiosk device configuration and status.
 * @interface Kiosk
 */
export interface Kiosk {
  /** Unique identifier for the kiosk. */
  id: number;
  /** Display name for the kiosk. */
  name: string;
  /** Physical location description. */
  location: string | null;
  /** Current operational status. */
  status: "active" | "locked" | "maintenance" | "offline";
  /** ISO timestamp of last heartbeat. */
  last_ping: string;
  /** ISO timestamp when kiosk was created. */
  created_at: string;
  /** ISO timestamp of last update. */
  updated_at: string;
}

/**
 * Aggregated sales data grouped by day.
 */
export interface SalesByDay {
  /** Date label for the sales bucket. */
  day: string;
  /** Total revenue generated on the day. */
  revenue: string;
  /** Number of orders fulfilled on the day. */
  orders: number;
}

/**
 * Aggregated sales metrics for a specific menu item.
 */
export interface SalesByItem {
  /** Identifier of the menu item. */
  item_id: number;
  /** Name of the menu item. */
  item_name: string;
  /** Category the item belongs to. */
  category: string;
  /** Quantity sold for the reporting period. */
  qty_sold: number;
  /** Revenue generated by the item during the reporting period. */
  revenue: number;
}

/**
 * Usage details for a product pulled from inventory.
 */
export interface ProductUse {
  /** Identifier of the inventory item consumed. */
  id: number;
  /** Name of the consumed item. */
  name: string;
  /** Category of the inventory item. */
  category: string;
  /** Unit of measurement used for the quantity. */
  unit: string;
  /** Quantity taken from inventory. */
  quantity_used: number;
  /** Quantity remaining after usage. */
  quantity_left: number;
  /** Whether the product should be restocked. */
  needs_restock: string;
}

/**
 * Leaderboard entry for top-selling items.
 */
export interface TopItems {
  /** Name of the popular item. */
  name: string;
  /** Quantity sold for the reporting period. */
  quantity: number;
}

/**
 * Aggregated cash totals grouped by employee.
 */
export interface CashTotals {
  /** Employee identifier. */
  id: number;
  /** Employee display name. */
  name: string;
  /** Total cash received by the employee. */
  total_cash_received: number;
}

/**
 * Ingredient definition describing the amount and measurement unit.
 */
export type Ingredient = {
  /** Ingredient name. */
  name: string;
  /** Quantity required. */
  quantity: number;
  /** Unit of measure for the ingredient. */
  unit?: string;
  /** Optional category for grouping. */
  category?: string;
  /** Threshold indicating when to restock the ingredient. */
  reorder_threshold?: number;
};

export type { Product, ComboSelection, OrderDetails };
