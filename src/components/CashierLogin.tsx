import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import pandaLogo from "../assets/panda-logo.svg";

interface CashierLoginProps {
  onLogin: (username: string, role: string) => void;
}

// Mock user database with roles
const USERS = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "manager", password: "manager123", role: "manager" },
  { username: "cashier1", password: "cashier123", role: "cashier" },
  { username: "cashier2", password: "cashier123", role: "cashier" },
];

export function CashierLogin({ onLogin }: CashierLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const user = USERS.find(
      (u) => u.username === username && u.password === password
    );

    if (user) {
      onLogin(user.username, user.role);
    } else {
      setError("Invalid username or password");
      setPassword("");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <img src={pandaLogo} alt="Panda Express" className="h-20 w-auto" />
          </div>
          <CardTitle className="text-[20px]">Cashier Terminal Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Employee ID</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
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
            {error && (
              <div className="text-red-600 text-center p-3 bg-red-50 rounded-md">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full h-14 text-lg">
              Login
            </Button>
          </form>
          <div className="mt-6 p-4 bg-blue-50 rounded-md">
            <p className="text-sm text-blue-900 mb-2">Demo Credentials:</p>
            <div className="text-xs text-blue-800 space-y-1">
              <p>Admin: admin / admin123</p>
              <p>Manager: manager / manager123</p>
              <p>Cashier: cashier1 / cashier123</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
