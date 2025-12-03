import { useEffect } from "react";
import { CashierLogin } from "@/components/CashierLogin";
import { User } from "../types";
import { API_BASE_URL } from "@/config";

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const BASE = API_BASE_URL;

export function LoginPage({ onLogin }: LoginPageProps) {
  useEffect(() => {
    fetch(`${BASE}/api/auth/logout`, { method: "POST", credentials: "include" }).catch(() => {});
  }, []);
  return <CashierLogin onLogin={onLogin} />;
}
