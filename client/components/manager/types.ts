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
