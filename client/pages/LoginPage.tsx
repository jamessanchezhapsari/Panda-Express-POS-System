import { useEffect } from "react";
import { CashierLogin } from "@/components/CashierLogin";
import { User } from "../types";
import { API_BASE_URL } from "@/config";

/**
 * Props for the cashier login page.
 */
interface LoginPageProps {
  /** Handler called after successful authentication. */
  onLogin: (user: User) => void;
}

const BASE = API_BASE_URL;

export function LoginPage({ onLogin }: LoginPageProps) {
  useEffect(() => {
    fetch(`${BASE}/api/auth/logout`, { method: "POST", credentials: "include" }).catch(() => {});
  }, []);
  return <CashierLogin onLogin={onLogin} />;
}
