import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { User } from "../types";
import { API_ENDPOINTS } from "../config";
import { useSessionTimeout } from "../hooks/useSessionTimeout";

interface AuthContextType {
  user: User | null;
  login: (user: User, redirect?: string | null) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const handleSessionExpiring = useCallback(() => {
    toast.warning("Your session will expire in 1 minute. Click anywhere to stay logged in.", {
      duration: 10000,
    });
  }, []);

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    toast.error("Your session has expired. Please log in again.");
    navigate("/login");
  }, [navigate]);

  // Session timeout hook - only enabled when user is logged in
  useSessionTimeout({
    onSessionExpiring: handleSessionExpiring,
    onSessionExpired: handleSessionExpired,
    enabled: !!user,
  });

  useEffect(() => {
    setIsLoading(false);
  }, []);

  const login = (loggedInUser: User, redirect?: string | null) => {
    setUser(loggedInUser);
    const first = (loggedInUser.full_name || "").split(" ")[0] || "Welcome";
    toast.success(`Welcome, ${first}!`);

    // If login was triggered by /kitchen, go back there
    if (redirect === "/kitchen") {
      // Only managers or cooks should access kitchen
      if (loggedInUser.role === "manager" || loggedInUser.role === "cook") {
        navigate("/kitchen");
      } else {
        // User tried to access kitchen but isn’t allowed → send them normally
        navigate(`/${loggedInUser.role}`);
      }
    } else if (redirect) {
      // Other redirects are safe
      navigate(redirect);
    } else {
      // Default login behavior
      navigate(`/cashier`);
    }
  };

  const logout = async () => {
    try {
      await fetch(API_ENDPOINTS.AUTH.LOGOUT, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    setUser(null);
    toast.success("Logged out successfully");
    navigate("/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
