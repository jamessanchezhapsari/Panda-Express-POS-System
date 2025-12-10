import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { User } from "../types";
import { API_ENDPOINTS } from "../config";

/**
 * Authentication context containing the current user and session actions.
 */
interface AuthContextType {
  /** Currently authenticated user or null if logged out. */
  user: User | null;
  /** Stores the user and triggers post-login navigation. */
  login: (user: User) => void;
  /** Clears the session and logs the user out. */
  logout: () => void;
  /** Indicates whether authentication state is loading. */
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setIsLoading(false);
  }, []);

  const login = (loggedInUser: User) => {
    setUser(loggedInUser);
    const first = (loggedInUser.full_name || "").split(" ")[0] || "Welcome";
    toast.success(`Welcome, ${first}!`);
    navigate("/cashier");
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
