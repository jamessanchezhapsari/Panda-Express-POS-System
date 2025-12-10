/**
 * @fileoverview Cashier login form component.
 * Provides employee ID and password authentication.
 * @module components/CashierLogin
 */

import { useRef, useState } from "react";
import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import pandaLogo from "../assets/panda-logo.svg";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { User } from "../types";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "./ui/input-otp";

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
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const handlePinChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 4);
    setPin(digitsOnly);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const normalizedPin = pin.trim();
    if (!/^\d{4}$/.test(normalizedPin)) {
      setError("Please enter your 4-digit PIN.");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch(API_ENDPOINTS.AUTH.LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pin: normalizedPin }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) { setError("Invalid PIN."); return; }
      if (res.status === 400) { setError(body.error || "Please enter your PIN."); return; }
      if (!res.ok)      { setError(body.error || "Server error"); return; }
      onLogin(body.user as User, body.token);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
      setPin("");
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
          <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2 text-center">
              <p className="text-sm text-muted-foreground">Enter your 4-digit PIN</p>
              <div className="flex justify-center">
                <InputOTP
                  maxLength={4}
                  value={pin}
                  onChange={handlePinChange}
                  onComplete={() => formRef.current?.requestSubmit()}
                  containerClassName="justify-center"
                  autoFocus
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>
            {error && <div className="text-red-600 text-center p-3 bg-red-50 rounded-md">{error}</div>}
            <Button disabled={loading} type="submit" className="w-full h-14 text-lg">
              {loading ? "Verifying..." : "Login"}
            </Button>
          </form>

          {/* PIN Info */}
          <div className="mt-6 pt-6 border-t text-center text-sm text-muted-foreground">
            Use your assigned 4-digit employee PIN to log in.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
