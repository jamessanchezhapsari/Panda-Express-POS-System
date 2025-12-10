/**
 * @fileoverview Customer context provider for kiosk customer sessions.
 * Manages customer authentication and loyalty points.
 * @module contexts/CustomerContext
 */

import { createContext, useContext, useState, ReactNode } from "react";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";

/**
 * Customer profile data structure.
 * @interface Customer
 */
interface Customer {
  /** Unique identifier for the customer. */
  id: number;
  /** Customer email address. */
  email: string;
  /** Full name associated with the customer. */
  full_name: string;
  /** Loyalty or reward points balance. */
  points: number;
}

/**
 * Shape of the customer context state and actions.
 */
interface CustomerContextType {
  /** Currently authenticated customer or null. */
  customer: Customer | null;
  /** Setter for updating the current customer. */
  setCustomer: (customer: Customer | null) => void;
  /** Updates the stored points balance. */
  updatePoints: (points: number) => void;
  /** Logs the customer out of the session. */
  logout: () => Promise<void>;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

/**
 * Provider component that manages customer authentication state for the kiosk.
 * Handles customer login, logout, and loyalty points updates.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Child components to wrap.
 * @returns {JSX.Element} The provider wrapper.
 */
export function CustomerProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);

  const updatePoints = (points: number) => {
    if (customer) {
      setCustomer({ ...customer, points });
    }
  };

  const logout = async () => {
    try {
      await authFetch(API_ENDPOINTS.CUSTOMER.LOGOUT, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
    setCustomer(null);
  };

  return (
    <CustomerContext.Provider value={{ customer, setCustomer, updatePoints, logout }}>
      {children}
    </CustomerContext.Provider>
  );
}

/**
 * Hook to access the customer context.
 * Must be used within a CustomerProvider.
 *
 * @returns {CustomerContextType} Customer context with customer data and actions.
 * @throws {Error} If used outside of CustomerProvider.
 *
 * @example
 * const { customer, setCustomer, updatePoints, logout } = useCustomer();
 * if (customer) {
 *   console.log(`Welcome ${customer.full_name}! Points: ${customer.points}`);
 * }
 */
export function useCustomer() {
  const context = useContext(CustomerContext);
  if (context === undefined) {
    throw new Error("useCustomer must be used within CustomerProvider");
  }
  return context;
}
