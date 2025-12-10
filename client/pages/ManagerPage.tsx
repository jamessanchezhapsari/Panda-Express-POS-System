/**
 * @fileoverview Manager dashboard page component.
 * Provides access to reports, inventory, employees, and system management.
 * @module pages/ManagerPage
 */

import { useState, useEffect } from "react";
import { ManagerDashboard } from "@/components/ManagerDashboard";
import { Order, User } from "../types";
import { Product } from "@/components/ProductCard";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";

/**
 * Props for the ManagerPage component.
 * @interface ManagerPageProps
 */
interface ManagerPageProps {
  /** Authenticated manager account. */
  user: User;
  /** Orders to display within the dashboard. */
  orders: Order[];
  /** Handler to return to the cashier interface. */
  onClose: () => void;
  /** Callback triggered to reset daily sales metrics. */
  onResetDailySales: () => void;
  /** Logs the manager out of the application. */
  onLogout: () => void;
  /** Handler to edit an order (navigates to cashier). */
  onEditOrder?: (orderId: string) => void;
}

/**
 * Manager dashboard page component.
 * Provides a comprehensive management interface including:
 * - Sales reports (X-Report, Z-Report)
 * - Inventory management
 * - Employee management
 * - Order history and management
 * - Kiosk and kitchen display management
 * - Menu item and pricing management
 *
 * @param {ManagerPageProps} props - Component props.
 * @returns {JSX.Element} The manager dashboard page.
 */
export function ManagerPage({ user, orders, onClose, onResetDailySales, onLogout, onEditOrder }: ManagerPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMenuItems = async () => {
      console.log('[ManagerPage] Fetching menu items...');
      try {
        const response = await authFetch(API_ENDPOINTS.MENU.ALL, {
          credentials: 'include',
        });
        console.log('[ManagerPage] Response status:', response.status);
        if (!response.ok) throw new Error('Failed to fetch menu items');
        const data = await response.json();
        console.log('[ManagerPage] Received data:', data.length, 'items');

        // Transform the API data to match Product interface
        const transformedProducts: Product[] = data.map((item: any) => ({
          id: String(item.id),
          name: item.name,
          category: item.category,
          price: item.price,
          image: "",
          description: "",
          availability: item.availability,
          is_seasonal: item.is_seasonal,
          is_premium: item.is_premium,
          premium_charge: item.premium_charge,
        }));

        console.log('[ManagerPage] Transformed products:', transformedProducts.length);
        setProducts(transformedProducts);
        setError(null);
      } catch (error) {
        console.error('[ManagerPage] Error fetching menu items:', error);
        setError(error instanceof Error ? error.message : 'Failed to load menu items');
        // Set empty products array so the page can still render
        setProducts([]);
      } finally {
        console.log('[ManagerPage] Setting isLoading to false');
        setIsLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  if (isLoading) {
    console.log('[ManagerPage] Rendering loading state');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    console.log('[ManagerPage] Rendering error state:', error);
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="bg-destructive/15 text-destructive px-6 py-4 rounded-md mb-4">
            <h3 className="font-semibold mb-2">Error Loading Manager Page</h3>
            <p className="text-sm">{error}</p>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Back to Cashier
          </button>
        </div>
      </div>
    );
  }

  console.log('[ManagerPage] Rendering ManagerDashboard with', products.length, 'products');
  return (
    <ManagerDashboard
      orders={orders}
      products={products}
      onClose={onClose}
      onResetDailySales={onResetDailySales}
      onLogout={onLogout}
      currentUser={user}
      onEditOrder={onEditOrder}
    />
  );
}
