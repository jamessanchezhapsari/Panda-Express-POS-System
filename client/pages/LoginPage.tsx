import { useEffect } from "react";
import { CashierLogin } from "@/components/CashierLogin";
import { User } from "../types";
import { API_BASE_URL } from "@/config";
import { clearAuthToken, authFetch } from "@/utils/authFetch";

/**
 * Props for the cashier login page.
 */
interface LoginPageProps {
  /** Handler called after successful authentication. */
  onLogin: (user: User, token?: string) => void;
}

const BASE = API_BASE_URL;

export function LoginPage({ onLogin }: LoginPageProps) {
  useEffect(() => {
    // Clear any existing token and logout on mount
    clearAuthToken();
    authFetch(`${BASE}/api/auth/logout`, { method: "POST" }).catch(() => {});
  }, []);
  return <CashierLogin onLogin={onLogin} />;
}
