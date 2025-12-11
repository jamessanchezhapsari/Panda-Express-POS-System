/**
 * @fileoverview Kiosk management component for the manager dashboard.
 * Provides CRUD operations and status control for kiosk devices.
 * @module components/manager/KioskManagement
 */

import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Plus, Lock, Unlock, Wrench, Power, Trash2 } from "lucide-react";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useManagerWebSocket } from "../../hooks/useManagerWebSocket";

/**
 * Kiosk device data structure.
 * @interface Kiosk
 */
export interface Kiosk {
  /** Unique kiosk ID. */
  id: number;
  /** Display name. */
  name: string;
  /** Physical location. */
  location: string | null;
  /** Current operational status. */
  status: "active" | "locked" | "maintenance" | "offline";
  /** Last heartbeat timestamp. */
  last_ping: string;
  /** Creation timestamp. */
  created_at: string;
  /** Last update timestamp. */
  updated_at: string;
}

/**
 * Props for the KioskManagement component.
 * @interface KioskManagementProps
 */
interface KioskManagementProps {
  /** Handler for error notifications. */
  onError: (message: string) => void;
  /** Handler for success notifications. */
  onSuccess: (message: string) => void;
}

/**
 * Kiosk management panel for the manager dashboard.
 * Displays all kiosks with status and provides controls for:
 * - Adding new kiosks
 * - Changing kiosk status (lock/unlock/maintenance)
 * - Deleting kiosks
 *
 * @param {KioskManagementProps} props - Component props.
 * @returns {JSX.Element} The kiosk management panel.
 */
export function KioskManagement({ onError, onSuccess }: KioskManagementProps) {
  const [kiosks, setKiosks] = useState<Kiosk[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState<{ open: boolean; kiosk: Kiosk | null }>({ open: false, kiosk: null });
  const [newKiosk, setNewKiosk] = useState({ name: "", location: "" });

  const fetchKiosks = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch(API_ENDPOINTS.KIOSK_MANAGEMENT.ALL, {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch kiosks");
      }

      const data = await response.json();
      setKiosks(data);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to fetch kiosks");
    } finally {
      setIsLoading(false);
    }
  };

  // WebSocket for real-time kiosk updates
  useManagerWebSocket({
    onKiosks: (data) => {
      console.log('[KioskManagement] Received kiosks via WebSocket:', data.length, 'kiosks');
      setKiosks(data);
    },
  });

  useEffect(() => {
    fetchKiosks();
    // No more polling - WebSocket handles real-time updates
  }, []);

  const updateKioskStatus = async (id: number, status: Kiosk["status"]) => {
    try {
      const response = await authFetch(API_ENDPOINTS.KIOSK_MANAGEMENT.UPDATE_STATUS(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update kiosk status");
      }

      const updatedKiosk = await response.json();
      //setKiosks((prev) => prev.map((k) => (k.id === id ? updatedKiosk : k)));
      onSuccess(`Kiosk "${updatedKiosk.name}" status updated to ${status}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update kiosk status");
    }
  };

  const addKiosk = async () => {
    if (!newKiosk.name.trim()) {
      onError("Kiosk name is required");
      return;
    }

    try {
      const response = await authFetch(API_ENDPOINTS.KIOSK_MANAGEMENT.CREATE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newKiosk.name,
          location: newKiosk.location || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to add kiosk");
      }

      const createdKiosk = await response.json();
      //setKiosks((prev) => [...prev, createdKiosk]);
      setNewKiosk({ name: "", location: "" });
      setShowAddDialog(false);
      onSuccess(`Kiosk "${createdKiosk.name}" added successfully`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to add kiosk");
    }
  };

  const deleteKiosk = async (id: number) => {
    try {
      const response = await authFetch(API_ENDPOINTS.KIOSK_MANAGEMENT.DELETE(id), {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to delete kiosk");
      }

      //setKiosks((prev) => prev.filter((k) => k.id !== id));
      setShowDeleteDialog({ open: false, kiosk: null });
      onSuccess("Kiosk deleted successfully");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to delete kiosk");
    }
  };

  const getStatusBadge = (status: Kiosk["status"]) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>;
      case "locked":
        return <Badge className="bg-red-500 hover:bg-red-600">Locked</Badge>;
      case "maintenance":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Maintenance</Badge>;
      case "offline":
        return <Badge className="bg-gray-500 hover:bg-gray-600">Offline</Badge>;
    }
  };

  const getLastPingStatus = (lastPing: string) => {
    const pingTime = new Date(lastPing);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - pingTime.getTime()) / (1000 * 60));

    if (diffMinutes < 5) {
      return <span className="text-green-600">Online ({diffMinutes}m ago)</span>;
    } else if (diffMinutes < 30) {
      return <span className="text-yellow-600">{diffMinutes}m ago</span>;
    } else {
      return <span className="text-red-600">Offline ({diffMinutes}m ago)</span>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center">
        <Button
          variant="outline"
          className="h-9 px-3 text-sm"
          onClick={() => setShowAddDialog(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Kiosk
        </Button>
        <span className="text-sm text-muted-foreground ml-auto">
          {kiosks.length} kiosks
        </span>
      </div>

      <ScrollArea className="max-h-[500px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Ping</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kiosks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  {isLoading ? "Loading..." : "No kiosks configured"}
                </TableCell>
              </TableRow>
            ) : (
              kiosks.map((kiosk) => (
                <TableRow key={kiosk.id}>
                  <TableCell>{kiosk.id}</TableCell>
                  <TableCell className="font-medium">{kiosk.name}</TableCell>
                  <TableCell>{kiosk.location || "-"}</TableCell>
                  <TableCell>{getStatusBadge(kiosk.status)}</TableCell>
                  <TableCell>{getLastPingStatus(kiosk.last_ping)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {kiosk.status === "locked" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateKioskStatus(kiosk.id, "active")}
                          title="Unlock Kiosk"
                        >
                          <Unlock className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateKioskStatus(kiosk.id, "locked")}
                          title="Lock Kiosk"
                        >
                          <Lock className="w-4 h-4" />
                        </Button>
                      )}
                      {kiosk.status === "maintenance" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateKioskStatus(kiosk.id, "active")}
                          title="End Maintenance"
                        >
                          <Power className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateKioskStatus(kiosk.id, "maintenance")}
                          title="Set Maintenance Mode"
                        >
                          <Wrench className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowDeleteDialog({ open: true, kiosk })}
                        title="Delete Kiosk"
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ScrollArea>

      {/* Add Kiosk Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Kiosk</DialogTitle>
            <DialogDescription>
              Register a new kiosk device for remote management.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="kiosk-name">Name *</Label>
              <Input
                id="kiosk-name"
                placeholder="e.g., Kiosk 1"
                value={newKiosk.name}
                onChange={(e) => setNewKiosk({ ...newKiosk, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="kiosk-location">Location</Label>
              <Input
                id="kiosk-location"
                placeholder="e.g., Front Entrance"
                value={newKiosk.location}
                onChange={(e) => setNewKiosk({ ...newKiosk, location: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={addKiosk}>Add Kiosk</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={showDeleteDialog.open}
        onOpenChange={(open) => setShowDeleteDialog({ open, kiosk: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Kiosk</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{showDeleteDialog.kiosk?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => showDeleteDialog.kiosk && deleteKiosk(showDeleteDialog.kiosk.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default KioskManagement;
