/**
 * @fileoverview Cashier login form component.
 * Provides employee ID and password authentication.
 * @module components/CashierLogin
 */

import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import pandaLogo from "../assets/panda-logo.svg";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { User } from "../types";

/**
 * Props for the CashierLogin component.
 * @interface CashierLoginProps
 */
interface CashierLoginProps {
  /** Handler called on successful login. */
  onLogin: (user: User, token?: string) => void;
}

/**
 * Login form for employee authentication.
 * Validates employee ID and password against the API.
 *
 * @param {CashierLoginProps} props - Component props.
 * @returns {JSX.Element} The login form.
 */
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
      const res = await authFetch(API_ENDPOINTS.AUTH.LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ employee_id: employeeId.trim(), password }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) { setError("Invalid employee ID or password."); return; }
      if (res.status === 400) { setError("Please enter both fields."); return; }
      if (!res.ok)      { setError(body.error || "Server error"); return; }
      onLogin(body.user as User, body.token);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
      setPassword("");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <img src={pandaLogo} alt="Panda Express" className="h-20 w-auto" />
          </div>
          <CardTitle className="text-xl">Employee Login</CardTitle>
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
