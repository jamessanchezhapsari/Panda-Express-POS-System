/**
 * @fileoverview Kiosk selection dialog for choosing which kiosk to use.
 * Displays available kiosks and allows selection.
 * @module components/KioskSelectionDialog
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Store, Loader2 } from "lucide-react";
import { API_ENDPOINTS } from "@/config";

/**
 * Kiosk device for selection.
 * @interface Kiosk
 */
interface Kiosk {
  /** Kiosk ID. */
  id: number;
  /** Display name. */
  name: string;
  /** Physical location. */
  location: string | null;
  /** Current status. */
  status: string;
}

/**
 * Props for the KioskSelectionDialog component.
 * @interface KioskSelectionDialogProps
 */
interface KioskSelectionDialogProps {
  /** Whether dialog is open. */
  open: boolean;
  /** Handler to close dialog. */
  onClose: () => void;
  /** Handler when kiosk is selected. */
  onSelectKiosk: (kioskId: number) => void;
}

/**
 * Dialog for selecting which kiosk to use.
 * Fetches available kiosks and displays them for selection.
 *
 * @param {KioskSelectionDialogProps} props - Component props.
 * @returns {JSX.Element} The kiosk selection dialog.
 */
export function KioskSelectionDialog({
  open,
  onClose,
  onSelectKiosk,
}: KioskSelectionDialogProps) {
  const [kiosks, setKiosks] = useState<Kiosk[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchKiosks();
    }
  }, [open]);

  const fetchKiosks = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ENDPOINTS.KIOSK.ACTIVE_KIOSKS);
      if (!response.ok) {
        throw new Error("Failed to fetch kiosks");
      }
      const data = await response.json();
      setKiosks(data);
    } catch (err) {
      setError("Failed to load kiosks. Please try again.");
      console.error("Error fetching kiosks:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectKiosk = (kioskId: number) => {
    onSelectKiosk(kioskId);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Select a Kiosk</DialogTitle>
          <DialogDescription>
            Choose which kiosk to open in a new tab
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {error && (
            <div className="text-center py-4">
              <p className="text-sm text-destructive mb-3">{error}</p>
              <Button onClick={fetchKiosks} variant="outline" size="sm">
                Retry
              </Button>
            </div>
          )}

          {!loading && !error && kiosks.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              No active kiosks available
            </div>
          )}

          {!loading && !error && kiosks.length > 0 && (
            <div className="grid gap-2">
              {kiosks.map((kiosk) => (
                <Button
                  key={kiosk.id}
                  variant="outline"
                  className="w-full justify-start h-auto py-3"
                  onClick={() => handleSelectKiosk(kiosk.id)}
                >
                  <Store className="mr-3 h-5 w-5" />
                  <div className="flex flex-col items-start">
                    <span className="font-medium">{kiosk.name}</span>
                    {kiosk.location && (
                      <span className="text-xs text-muted-foreground">
                        {kiosk.location}
                      </span>
                    )}
                  </div>
                </Button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
