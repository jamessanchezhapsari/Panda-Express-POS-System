import { Product } from "../ProductCard";

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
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
