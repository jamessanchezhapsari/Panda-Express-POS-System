export interface MenuItem {
    id: number;
    name: string;
    category: string;
    price: number;
    availability: boolean;
    start_date: Date;
    end_date: Date;
}