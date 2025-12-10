/**
 * Menu item served to customers, including pricing and availability details.
 */
export interface MenuItem {
  /** Unique identifier for the menu item. */
  id: number;
  /** Display name of the menu offering. */
  name: string;
  /** Category grouping, such as entree or side. */
  category: string;
  /** Current price charged to customers. */
  price: number;
  /** Whether the item can be ordered right now. */
  availability: boolean;
  /** Start date when the item becomes available. */
  start_date: Date;
  /** End date after which the item is unavailable. */
  end_date: Date;
}

/**
 * Inventory usage metrics for a product.
 */
export interface ProductUse {
  /** Identifier of the inventory record used. */
  id: number;
  /** Name of the item consumed. */
  name: string;
  /** Category of the item consumed. */
  category: string;
  /** Unit of measurement for the quantity. */
  unit: string;
  /** Quantity pulled from stock. */
  quantity_used: number;
  /** Quantity remaining after usage. */
  quantity_left: number;
  /** Indicator for whether restocking is required. */
  needs_restock: string;
}

/**
 * Top-selling items summary entry.
 */
export interface TopItems {
  /** Name of the best-performing item. */
  name: string;
  /** Number of units sold in the period. */
  quantity: number;
}

/**
 * Order submitted through the system.
 */
export interface Order {
  /** Optional identifier assigned after persistence. */
  id?: number;
  /** Employee responsible for the order. */
  employee_id: number;
  /** Type of order, such as dine-in or takeaway. */
  order_type: number;
  /** Total price charged to the customer. */
  total_price: number;
  /** Current state of the order lifecycle. */
  order_status: string;
  /** Time the order was placed. */
  order_timestamp: Date;
}

/**
 * Aggregated hourly report of orders and revenue.
 */
export interface XReport {
  /** Hour block represented in the report. */
  hour: number;
  /** Number of orders completed during the hour. */
  orders: number;
  /** Total revenue generated in the hour. */
  revenue: number;
}

/**
 * Inventory record representing stocked goods.
 */
export interface Inventory {
  /** Unique identifier for the inventory entry. */
  id: number;
  /** Name of the item in stock. */
  name: string;
  /** Amount currently available. */
  quantity: number;
  /** Unit of measure for the quantity. */
  unit: string;
  /** Threshold that triggers restocking. */
  reorder_threshold: number;
  /** Whether the item is currently available. */
  availability: boolean;
}

/**
 * Inventory item enriched with category information.
 */
export interface InventoryItem {
  /** Unique identifier for the inventory entry. */
  id: number;
  /** Name of the stocked item. */
  name: string;
  /** Amount currently available. */
  quantity: number;
  /** Category label for the item. */
  category: string;
  /** Unit of measure for the quantity. */
  unit: string;
  /** Threshold that triggers restocking. */
  reorder_threshold: number;
  /** Whether the item is currently available. */
  availability: boolean;
}

/**
 * Logged restock event for an inventory item.
 */
export interface RestockHistory {
  /** Identifier of the inventory item restocked. */
  inventory_id: number;
  /** Name of the inventory item. */
  name: string;
  /** Quantity added back into stock. */
  quantity: number;
  /** Unit of measure for the restocked quantity. */
  unit: string;
  /** Time the restock was recorded. */
  restock_timestamp: Date;
}

/**
 * Representation of a restock transaction.
 */
export interface InventoryRestock {
  /** Unique identifier for the restock entry. */
  id: number;
  /** Identifier of the inventory item being replenished. */
  inventory_id: number;
  /** Quantity added to the item. */
  quantity: number;
  /** Time the restock occurred. */
  restock_timestamp: Date;
}

/**
 * Employee record stored in the database.
 */
export interface Employee {
  /** Unique identifier for the employee. */
  id: number;
  /** Employee's full name. */
  name: string;
  /** Position or role within the organization. */
  role: string;
}

/**
 * Sales summary for a specific item.
 */
export interface SalesByItem {
  /** Identifier of the item sold. */
  item_id: number;
  /** Name of the item sold. */
  item_name: string;
  /** Category of the item. */
  category: string;
  /** Quantity sold during the period. */
  qty_sold: number;
}

/**
 * Sales summary aggregated by day.
 */
export interface SalesByDay {
  /** Date representing the sales bucket. */
  day: Date;
  /** Total revenue generated on the day. */
  revenue: number;
  /** Number of orders completed on the day. */
  orders: number;
}

