export interface MenuItem {
    id: number;
    name: string;
    category: string;
    price: number;
    availability: boolean;
    start_date: Date;
    end_date: Date;
}


export interface XReport{
    hour: number;
    orders: number;
    revenue: number;
}

export interface Inventory{
    id: number;
    name: string;
    quantity: number;
    unit: string;
    reorder_threshold: number;
    availability: boolean;
}

export interface RestockHistory{
    inventory_id: number;
    name: string;
    quantity: number;
    unit: string;
    restock_timestamp: Date;
}

export interface Employee{
    id: number;
    name: string;
    role: string;
}


export interface SalesByItem{
    id: number;
    name: string;
    category: string;
    sold: number;
}


export interface SalesByDay{
    day: Date;
    revenue: string;
    orders: number;
}