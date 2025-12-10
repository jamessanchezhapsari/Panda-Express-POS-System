/**
 * Individual item included in an order.
 */
export interface OrderItem {
  /** Display name of the item. */
  name: string;
  /** Type of item, such as entree or side. */
  type: string;
  /** Quantity ordered. */
  quantity: number;
}

/**
 * Combo order containing multiple items.
 */
export interface OrderCombo {
  /** Identifier of the combo instance. */
  combo_id: number;
  /** Identifier for the combo type. */
  combo_type_id: number;
  /** Name of the combo. */
  combo_name: string;
  /** Items included within the combo. */
  items: OrderItem[];
}

/**
 * Order information used by the kitchen display.
 */
export interface Order {
  /** Unique identifier of the order. */
  id: number;
  /** Identifier of the employee handling the order. */
  employee_id: number;
  /** Order type code for routing and reporting. */
  order_type: number;
  /** Total price charged for the order. */
  total_price: number;
  /** Current status of the order. */
  order_status: string;
  /** Timestamp for when the order was placed. */
  order_timestamp: Date | string;
  /** Name of the customer if provided. */
  customer_name: string | null;
  /** Combos included in the order. */
  combos?: OrderCombo[];
  /** Standalone items included in the order. */
  items?: OrderItem[];
}
