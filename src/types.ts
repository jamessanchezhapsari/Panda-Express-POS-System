import type { ComboSelection } from "./components/ComboBuilder";
import type { Product } from "./components/ProductCard";
import type { OrderDetails } from "./components/CheckoutForm";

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
  employee_id: number | string;
  email: string;
  full_name: string;
  role: "admin" | "manager" | "cashier";
}

export type { Product, ComboSelection, OrderDetails };
