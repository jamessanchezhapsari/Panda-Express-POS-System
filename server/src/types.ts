export interface MenuItem {
  id: number;
  name: string;
  category: string;
  price: number;
  availability: boolean;
  start_date: Date;
  end_date: Date;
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

export interface Order {
  id?: number;
  employee_id: number;
  order_type: number;
  total_price: number;
  order_status: string;
  order_timestamp: Date;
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
  restock_timestamp: Date;
}

export interface InventoryRestock {
  id: number;
  inventory_id: number;
  quantity: number;
  restock_timestamp: Date;
}

export interface Employee {
  id: number;
  name: string;
  role: string;
}

export interface SalesByItem {
  item_id: number;
  item_name: string;
  category: string;
  qty_sold: number;
}

export interface SalesByDay {
  day: Date;
  revenue: number;
  orders: number;
}

