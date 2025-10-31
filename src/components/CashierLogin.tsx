import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import pandaLogo from "../assets/panda-logo.svg";

interface CashierLoginProps {
  onLogin: (username: string, role: string) => void;
}

export function CashierLogin({ onLogin }: CashierLoginProps) {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ employee_id: employeeId.trim(), password })
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setError("Invalid employee ID or password.");
        return;
      }
      if (res.status === 400) {
        setError("Please enter both fields.");
        return;
      }
      if (!res.ok) {
        setError(body.error || "Server error");
        return;
      }
      onLogin(body.user.email ?? String(body.user.employee_id), body.user.role);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
      setPassword("");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <img src={pandaLogo} alt="Panda Express" className="h-20 w-auto" />
          </div>
          <CardTitle className="text-[20px]">Cashier / Manager Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input
                id="employeeId"
                type="text"
                inputMode="numeric"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter your employee ID"
                className="h-14 text-lg"
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-14 text-lg"
                required
              />
            </div>
            {error && <div className="text-red-600 text-center p-3 bg-red-50 rounded-md">{error}</div>}
            <Button disabled={loading} type="submit" className="w-full h-14 text-lg">
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
``
