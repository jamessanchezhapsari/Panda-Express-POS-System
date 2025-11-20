import { CashierLogin } from "../components/CashierLogin";
import { User } from "../types";

interface LoginPageProps {
  onLogin: (user: User) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  return <CashierLogin onLogin={onLogin} />;
}
