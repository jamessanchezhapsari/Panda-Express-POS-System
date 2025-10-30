import { ComboSelection } from "./components/ComboBuilder";
import { Product } from "./components/ProductCard";
import { OrderDetails } from "./components/CheckoutForm";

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
  username: string;
  role: string;
}

export type { Product, ComboSelection, OrderDetails };
