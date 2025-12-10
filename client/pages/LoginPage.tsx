/**
 * @fileoverview Employee login page component.
 * Provides authentication for cashiers, managers, and kitchen staff.
 * @module pages/LoginPage
 */

import { useEffect } from "react";
import { CashierLogin } from "@/components/CashierLogin";
import { User } from "../types";
import { API_BASE_URL } from "@/config";
import { clearAuthToken, authFetch } from "@/utils/authFetch";

/**
 * Props for the LoginPage component.
 * @interface LoginPageProps
 */
interface LoginPageProps {
  /** Handler called after successful authentication. */
  onLogin: (user: User, token?: string) => void;
}

/** API base URL. */
const BASE = API_BASE_URL;

/**
 * Login page for employee authentication.
 * Clears existing tokens and provides login form.
 *
 * @param {LoginPageProps} props - Component props.
 * @returns {JSX.Element} The login page.
 */
export function LoginPage({ onLogin }: LoginPageProps) {
  useEffect(() => {
    // Clear any existing token and logout on mount
    clearAuthToken();
    authFetch(`${BASE}/api/auth/logout`, { method: "POST" }).catch(() => {});
  }, []);
  return <CashierLogin onLogin={onLogin} />;
}
