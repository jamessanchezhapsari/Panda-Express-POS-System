import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { API_ENDPOINTS } from "@/config";
import { useCustomer } from "@/contexts/CustomerContext";
import { Loader2, RefreshCcw, ShieldCheck } from "lucide-react";

type SessionStatus = "idle" | "loading" | "pending" | "claimed" | "expired" | "error";

interface QRLoginSession {
  code: string;
  displayCode?: string;
  expiresAt: string;
}

interface QRLoginDialogProps {
  open: boolean;
  onClose: () => void;
  kioskId?: string | null;
}

const POLL_INTERVAL_MS = 2000;
const deriveDisplayCode = (code: string) =>
  code?.replace(/-/g, "").toUpperCase().slice(-6) ?? "";

export function QRLoginDialog({ open, onClose, kioskId }: QRLoginDialogProps) {
  const { setCustomer } = useCustomer();
  const [session, setSession] = useState<QRLoginSession | null>(null);
  const [status, setStatus] = useState<SessionStatus>("idle");
  const [countdown, setCountdown] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const resetState = useCallback(() => {
    setSession(null);
    setStatus("idle");
    setCountdown(0);
    setErrorMsg("");
  }, []);

  const createSession = useCallback(async () => {
    setStatus("loading");
    setErrorMsg("");
    try {
      const body = kioskId ? { kioskId } : {};
      const res = await fetch(API_ENDPOINTS.CUSTOMER.QR_CREATE_SESSION, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error("failed_to_create_session");
      }

      const data = await res.json();
      setSession({
        code: data.code,
        displayCode: data.displayCode ?? deriveDisplayCode(data.code),
        expiresAt: data.expiresAt,
      });
      setStatus("pending");
    } catch (error) {
      console.error("[QR LOGIN] Unable to create session:", error);
      setErrorMsg("Unable to generate QR code. Please try again.");
      setStatus("error");
    }
  }, [kioskId]);

  const pollStatus = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetch(API_ENDPOINTS.CUSTOMER.QR_SESSION_STATUS(session.code), {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("failed_to_poll_status");
      }
      const data = await res.json();

      if (data.status === "claimed") {
        if (data.customer) {
          setCustomer(data.customer);
        }
        setStatus("claimed");
      } else if (data.status === "expired") {
        setStatus("expired");
      } else {
        setStatus((prev) => (prev === "pending" ? prev : "pending"));
      }
    } catch (error) {
      console.error("[QR LOGIN] Status polling failed:", error);
    }
  }, [session, setCustomer]);

  // Create session whenever dialog opens
  useEffect(() => {
    if (!open) {
      resetState();
      return;
    }
    createSession();
  }, [open, createSession, resetState]);

  // Poll session status
  useEffect(() => {
    if (!open || !session || status !== "pending") return;
    pollStatus();
    const interval = setInterval(() => {
      pollStatus();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [open, session, status, pollStatus]);

  // Countdown timer
  useEffect(() => {
    if (!session || status !== "pending") return;

    const tick = () => {
      const expires = new Date(session.expiresAt).getTime();
      const remaining = Math.max(0, Math.floor((expires - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) {
        setStatus("expired");
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session, status]);

  // Auto-close shortly after success
  useEffect(() => {
    if (status !== "claimed") return;
    const timeout = setTimeout(() => {
      onClose();
      resetState();
    }, 1200);
    return () => clearTimeout(timeout);
  }, [status, onClose, resetState]);

  const countdownDisplay = useMemo(() => {
    const minutes = Math.floor(countdown / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (countdown % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }, [countdown]);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => (!isOpen ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Scan to sign in</DialogTitle>
          <DialogDescription>
            Open the Panda mobile app, tap the camera icon, and scan this code to link the kiosk.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4">
          {status === "loading" && (
            <div className="flex flex-col items-center gap-3 py-10">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <p className="text-muted-foreground">Generating secure QR code...</p>
            </div>
          )}

          {status !== "loading" && session && (
            <>
              <div className="rounded-2xl border bg-white p-4 shadow-inner">
                {status === "claimed" ? (
                  <div className="flex flex-col items-center gap-2 px-6 py-4 text-green-600">
                    <ShieldCheck className="w-12 h-12" />
                    <p className="font-semibold text-lg">Signed in!</p>
                  </div>
                ) : (
                  <QRCodeCanvas
                    value={session.code}
                    size={220}
                    includeMargin
                    className={`${status === "expired" ? "opacity-40" : ""}`}
                  />
                )}
              </div>

              <div className="text-center">
                <p className="text-3xl font-mono tracking-[0.4em]">
                  {session.displayCode ?? deriveDisplayCode(session.code)}
                </p>
                {status === "pending" && (
                  <p className="text-sm text-muted-foreground mt-1">Expires in {countdownDisplay}</p>
                )}
              </div>
            </>
          )}

          {(status === "expired" || status === "error") && (
            <div className="w-full text-center text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              {status === "expired" ? "This code expired. Generate a new one." : errorMsg}
            </div>
          )}

          <div className="w-full flex flex-col gap-2 text-sm text-muted-foreground">
            <span>1. On your phone, open the Panda Rewards app</span>
            <span>2. Tap the QR camera button</span>
            <span>3. Point the camera at this screen</span>
          </div>

          <div className="flex w-full gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                resetState();
                createSession();
              }}
              disabled={status === "loading"}
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              Refresh Code
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

