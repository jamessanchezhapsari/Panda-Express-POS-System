import { useEffect } from "react";
import { CashierLogin } from "../components/CashierLogin";
import { User } from "../types";

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const BASE = import.meta.env.VITE_SERVER_URL ?? "http://localhost:8080";

export function LoginPage({ onLogin }: LoginPageProps) {
  useEffect(() => {
    fetch(`${BASE}/api/auth/logout`, { method: "POST", credentials: "include" }).catch(() => {});
  }, []);
  return <CashierLogin onLogin={onLogin} />;
}
