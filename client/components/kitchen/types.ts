export interface OrderItem {
  name: string;
  type: string;
  quantity: number;
}

export interface OrderCombo {
  combo_id: number;
  combo_type_id: number;
  combo_name: string;
  items: OrderItem[];
}

export interface Order {
  id: number;
  employee_id: number;
  order_type: number;
  total_price: number;
  order_status: string;
  order_timestamp: Date | string;
  customer_name: string | null;
  combos?: OrderCombo[];
  items?: OrderItem[];
}
