export interface MenuItem {
    id: number;
    name: string;
    category: string;
    price: number;
    availability: boolean;
    start_date: Date;
    end_date: Date;
}

export interface Order {
    id: number;
    employee_id: number;
    order_type: number;
    total_price: number;
    order_status: string;
    order_timestamp: Date;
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

export interface InventoryRestock {
    id: number;
    inventory_id: number;
    quantity: number;
    restock_timestamp: Date;
}