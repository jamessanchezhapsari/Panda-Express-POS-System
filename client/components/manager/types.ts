import { Product } from "../ProductCard";

/**
 * Item included in a manager-facing order view.
 */
export interface CartItem {
  /** Product being ordered. */
  product: Product;
  /** Quantity requested by the customer. */
  quantity: number;
}

/**
 * Order details exposed to manager screens.
 */
export interface Order {
  /** Unique identifier for the order. */
  id: string;
  /** Items that make up the order. */
  items: CartItem[];
  /** Contact and delivery details captured for the order. */
  orderDetails: {
    /** Customer name. */
    name: string;
    /** Customer email address. */
    email: string;
    /** Customer phone number. */
    phone: string;
    /** Delivery address. */
    address: string;
    /** Selected delivery method. */
    deliveryMethod: string;
    /** Additional customer notes. */
    notes: string;
  };
  /** Date the order was placed. */
  timestamp: Date;
  /** Total order amount. */
  total: number;
}

// Order Management Types
export interface OrderDetails {
  id: number;
  employee_id: number;
  customer_id: number | null;
  customer_name: string | null;
  order_type: number;
  total_price: string;
  order_status: OrderStatus;
  order_timestamp: string;
  combos: OrderCombo[];
  payment: OrderPayment | null;
}

export type OrderStatus =
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "Refunded"
  | "Partially Refunded";

export interface OrderCombo {
  combo_id: number;
  combo_type_id: number;
  combo_name: string;
  combo_price: number;
  items: OrderItem[];
}

export interface OrderItem {
  combo_item_id: number;
  menu_item_id: number;
  name: string;
  price: number;
  type: string;
}

export interface OrderPayment {
  id: number;
  payment_type: string;
  amount: string;
  timestamp?: string;
}

export interface CancelOrderRequest {
  manager_id: number;
  reason?: string;
  restore_inventory?: boolean;
}

export interface RefundOrderRequest {
  manager_id: number;
  refund_type: "full" | "partial";
  refund_amount?: number;
  reason?: string;
  restore_inventory?: boolean;
}

export interface EditOrderRequest {
  employee_id: number;
  items: {
    combo_type_id: number;
    combo_items: {
      menu_item_id: number;
      quantity: number;
    }[];
  }[];
}

export interface OrderActionResponse {
  success: boolean;
  message: string;
  order_id: number | string;
  [key: string]: any;
}
