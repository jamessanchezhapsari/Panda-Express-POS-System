/**
 * @fileoverview Customer registration dialog for loyalty program.
 * Allows new customers to create accounts and earn points.
 * @module components/CustomerRegistrationDialog
 */

import { useState, FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_BASE_URL } from "@/config";

/**
 * Props for the CustomerRegistrationDialog component.
 * @interface CustomerRegistrationDialogProps
 */
interface CustomerRegistrationDialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Handler to control dialog visibility. */
  onOpenChange: (open: boolean) => void;
  /** Handler called on successful registration. */
  onSuccess: (customer: { id: number; email: string; full_name: string; points: number }) => void;
  /** Handler to switch to login view. */
  onSwitchToLogin?: () => void;
  /** Optional translation strings for i18n. */
  translations?: {
    /** Dialog title. */
    title: string;
    /** Dialog description. */
    description: string;
    /** Full name field label. */
    fullNameLabel: string;
    /** Full name field placeholder. */
    fullNamePlaceholder: string;
    /** Email field label. */
    emailLabel: string;
    /** Email field placeholder. */
    emailPlaceholder: string;
    /** Password field label. */
    passwordLabel: string;
    /** Password field placeholder. */
    passwordPlaceholder: string;
    /** Confirm password label. */
    confirmPasswordLabel: string;
    /** Confirm password placeholder. */
    confirmPasswordPlaceholder: string;
    /** Create account button text. */
    createAccountButton: string;
    /** Creating account button text. */
    creatingButton: string;
    /** Have account text. */
    haveAccountText: string;
    /** Sign in link text. */
    signInLink: string;
  };
}

/** Default English translations for the registration dialog. */
const defaultTranslations = {
  title: "Create Account",
  description: "Sign up for a rewards account to earn points with every purchase",
  fullNameLabel: "Full Name",
  fullNamePlaceholder: "Enter your full name",
  emailLabel: "Email",
  emailPlaceholder: "Enter your email",
  passwordLabel: "Password",
  passwordPlaceholder: "Enter password (min 8 characters)",
  confirmPasswordLabel: "Confirm Password",
  confirmPasswordPlaceholder: "Re-enter your password",
  createAccountButton: "Create Account",
  creatingButton: "Creating...",
  haveAccountText: "Already have an account?",
  signInLink: "Sign In",
};

/**
 * Dialog for customer rewards account registration.
 * Handles form submission, validation, and translation overrides.
 *
 * @param {CustomerRegistrationDialogProps} props - Component props.
 * @returns {JSX.Element} The registration dialog UI.
 */
export function CustomerRegistrationDialog({
  open,
  onOpenChange,
  onSuccess,
  onSwitchToLogin,
  translations = defaultTranslations,
}: CustomerRegistrationDialogProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const t = { ...defaultTranslations, ...translations };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    // Client-side validation
    if (!fullName.trim()) {
      setError("Full name is required");
      return;
    }

    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/customer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, full_name: fullName }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Handle specific error cases
        if (data.error === "email_exists") {
          setError("An account with this email already exists");
        } else if (data.error === "password_too_short") {
          setError("Password must be at least 8 characters");
        } else if (data.error === "invalid_email") {
          setError("Please enter a valid email address");
        } else if (data.error === "missing_fields") {
          setError("All fields are required");
        } else {
          setError("Registration failed. Please try again.");
        }
        setLoading(false);
        return;
      }

      // Success - clear form and notify parent
      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setError("");
      onSuccess(data.customer);
      onOpenChange(false);
    } catch (err) {
      console.error("Registration error:", err);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t.title}</DialogTitle>
          <DialogDescription className="text-base">
            {t.description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-base">
              {t.fullNameLabel}
            </Label>
            <Input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.fullNamePlaceholder}
              className="h-12 text-base"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-base">
              {t.emailLabel}
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="h-12 text-base"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-base">
              {t.passwordLabel}
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              className="h-12 text-base"
              required
              minLength={8}
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-base">
              {t.confirmPasswordLabel}
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t.confirmPasswordPlaceholder}
              className="h-12 text-base"
              required
              minLength={8}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm bg-red-50 p-3 rounded">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              className="w-full h-12 text-base"
              disabled={loading}
            >
              {loading ? t.creatingButton : t.createAccountButton}
            </Button>

            {onSwitchToLogin && (
              <div className="text-center text-sm">
                {t.haveAccountText}{" "}
                <button
                  type="button"
                  onClick={onSwitchToLogin}
                  className="text-red-600 hover:underline font-medium"
                  disabled={loading}
                >
                  {t.signInLink}
                </button>
              </div>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
