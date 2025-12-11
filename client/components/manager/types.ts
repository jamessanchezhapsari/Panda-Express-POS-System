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

/**
 * Detailed order information for manager views.
 * @interface OrderDetails
 */
export interface OrderDetails {
  /** Unique order identifier. */
  id: number;
  /** ID of employee who created the order. */
  employee_id: number;
  /** Customer ID if logged in, null for guest orders. */
  customer_id: number | null;
  /** Customer name if provided. */
  customer_name: string | null;
  /** Order type: 1 for dine-in, 2 for to-go. */
  order_type: number;
  /** Total price as string for decimal precision. */
  total_price: string;
  /** Current status of the order. */
  order_status: OrderStatus;
  /** ISO timestamp when order was placed. */
  order_timestamp: string;
  /** Combo meals included in the order. */
  combos: OrderCombo[];
  /** Payment information if available. */
  payment: OrderPayment | null;
}

/**
 * Possible states an order can be in.
 * @typedef OrderStatus
 */
export type OrderStatus =
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "Refunded"
  | "Partially Refunded";

/**
 * Combo meal within an order.
 * @interface OrderCombo
 */
export interface OrderCombo {
  /** Unique combo instance ID. */
  combo_id: number;
  /** Type of combo (Bowl, Plate, etc.). */
  combo_type_id: number;
  /** Display name of the combo type. */
  combo_name: string;
  /** Price of this combo including premium charges. */
  combo_price: number;
  /** Items included in this combo. */
  items: OrderItem[];
}

/**
 * Individual item within a combo or order.
 * @interface OrderItem
 */
export interface OrderItem {
  /** Unique combo-item association ID. */
  combo_item_id: number;
  /** Menu item ID from the menu_items table. */
  menu_item_id: number;
  /** Display name of the item. */
  name: string;
  /** Price of the item. */
  price: number;
  /** Category type (entree, side, drink, etc.). */
  type: string;
}

/**
 * Payment record for an order.
 * @interface OrderPayment
 */
export interface OrderPayment {
  /** Unique payment ID. */
  id: number;
  /** Payment method (card, cash, etc.). */
  payment_type: string;
  /** Payment amount as string for precision. */
  amount: string;
  /** ISO timestamp of payment. */
  timestamp?: string;
}

/**
 * Request payload for canceling an order.
 * @interface CancelOrderRequest
 */
export interface CancelOrderRequest {
  /** ID of manager approving the cancellation. */
  manager_id: number;
  /** Reason for cancellation. */
  reason?: string;
  /** Whether to return items to inventory. */
  restore_inventory?: boolean;
}

/**
 * Request payload for refunding an order.
 * @interface RefundOrderRequest
 */
export interface RefundOrderRequest {
  /** ID of manager approving the refund. */
  manager_id: number;
  /** Type of refund to process. */
  refund_type: "full" | "partial";
  /** Amount to refund for partial refunds. */
  refund_amount?: number;
  /** Reason for the refund. */
  reason?: string;
  /** Whether to return items to inventory. */
  restore_inventory?: boolean;
}

/**
 * Request payload for editing an existing order.
 * @interface EditOrderRequest
 */
export interface EditOrderRequest {
  /** ID of employee making the edit. */
  employee_id: number;
  /** New items to replace existing order items. */
  items: {
    /** Combo type ID for the item group. */
    combo_type_id: number;
    /** Menu items in this combo. */
    combo_items: {
      /** Menu item ID. */
      menu_item_id: number;
      /** Quantity of this item. */
      quantity: number;
    }[];
  }[];
}

/**
 * Response from order action endpoints (cancel, refund, edit).
 * @interface OrderActionResponse
 */
export interface OrderActionResponse {
  /** Whether the action succeeded. */
  success: boolean;
  /** Human-readable result message. */
  message: string;
  /** ID of the affected order. */
  order_id: number | string;
  /** Additional response data. */
  [key: string]: any;
}
