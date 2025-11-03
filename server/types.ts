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
    employee_id: number;
    order_type: number;
    total_price: number;
    order_status: string;
    order_timestamp: Date;
}