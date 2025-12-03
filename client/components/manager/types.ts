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
