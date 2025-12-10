/**
 * @fileoverview Authentication context provider for employee sessions.
 * Manages login state, session timeout, and automatic token refresh.
 * @module contexts/AuthContext
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { User } from "../types";
import { API_ENDPOINTS } from "../config";
import { useSessionTimeout } from "../hooks/useSessionTimeout";
import { authFetch, setAuthToken, clearAuthToken, getAuthToken } from "../utils/authFetch";

/**
 * Authentication context type definition.
 * @interface AuthContextType
 */
interface AuthContextType {
  /** Currently authenticated user or null if logged out. */
  user: User | null;
  /** Stores the user and triggers post-login navigation. */
  login: (user: User, token?: string, redirect?: string | null) => void;
  /** Clears the session and logs the user out. */
  logout: () => void;
  /** Indicates whether authentication state is loading. */
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Provider component that manages employee authentication state.
 * Handles session restoration from localStorage, automatic token refresh,
 * and 15-minute session timeout with activity tracking.
 *
 * @param {Object} props - Component props.
 * @param {ReactNode} props.children - Child components to wrap.
 * @returns {JSX.Element} The provider wrapper.
 */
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
    // Try to restore session from localStorage token on mount
    const restoreSession = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const res = await authFetch(API_ENDPOINTS.AUTH.ME);
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
          } else {
            // Token invalid, clear it
            clearAuthToken();
          }
        } catch {
          clearAuthToken();
        }
      }
      setIsLoading(false);
    };
    restoreSession();
  }, []);

  const login = (loggedInUser: User, token?: string, redirect?: string | null) => {
    setUser(loggedInUser);
    if (token) {
      setAuthToken(token);
    }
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
      await authFetch(API_ENDPOINTS.AUTH.LOGOUT, {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    clearAuthToken();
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

/**
 * Hook to access the authentication context.
 * Must be used within an AuthProvider.
 *
 * @returns {AuthContextType} Authentication context with user, login, logout, and isLoading.
 * @throws {Error} If used outside of AuthProvider.
 *
 * @example
 * const { user, login, logout } = useAuth();
 * if (!user) return <LoginPage />;
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
