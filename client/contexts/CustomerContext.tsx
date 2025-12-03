import { createContext, useContext, useState, ReactNode } from "react";
import { API_ENDPOINTS } from "../config";

interface Customer {
  id: number;
  email: string;
  full_name: string;
  points: number;
}

interface CustomerContextType {
  customer: Customer | null;
  setCustomer: (customer: Customer | null) => void;
  updatePoints: (points: number) => void;
  logout: () => Promise<void>;
}

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);

  const updatePoints = (points: number) => {
    if (customer) {
      setCustomer({ ...customer, points });
    }
  };

  const logout = async () => {
    try {
      await fetch(API_ENDPOINTS.CUSTOMER.LOGOUT, {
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

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (context === undefined) {
    throw new Error("useCustomer must be used within CustomerProvider");
  }
  return context;
}
