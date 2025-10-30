import { CashierLogin } from "../components/CashierLogin";

interface LoginPageProps {
  onLogin: (username: string, role: string) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  return <CashierLogin onLogin={onLogin} />;
}
