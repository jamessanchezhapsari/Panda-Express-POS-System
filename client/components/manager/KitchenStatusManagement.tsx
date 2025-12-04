import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Lock, Unlock, Wrench, Power, RefreshCw } from "lucide-react";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useManagerWebSocket } from "../../hooks/useManagerWebSocket";

export interface KitchenStatusData {
  id: number;
  status: "active" | "locked" | "maintenance" | "offline";
  last_ping: string;
  created_at: string;
  updated_at: string;
}

interface KitchenStatusManagementProps {
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

export function KitchenStatusManagement({ onError, onSuccess }: KitchenStatusManagementProps) {
  const [kitchenStatus, setKitchenStatus] = useState<KitchenStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchKitchenStatus = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch(API_ENDPOINTS.KITCHEN_STATUS.GET, {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch kitchen status");
      }

      const data = await response.json();
      setKitchenStatus(data);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to fetch kitchen status");
    } finally {
      setIsLoading(false);
    }
  };

  // WebSocket for real-time kitchen status updates
  useManagerWebSocket({
    onKitchenStatus: (data) => {
      console.log('[KitchenStatusManagement] Received kitchen_status via WebSocket:', data);
      setKitchenStatus(data);
    },
  });

  useEffect(() => {
    fetchKitchenStatus();
  }, []);

  const updateKitchenStatus = async (status: KitchenStatusData["status"]) => {
    try {
      const response = await authFetch(API_ENDPOINTS.KITCHEN_STATUS.UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update kitchen status");
      }

      const updatedStatus = await response.json();
      setKitchenStatus(updatedStatus);
      onSuccess(`Kitchen display status updated to ${status}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update kitchen status");
    }
  };

  const getStatusBadge = (status: KitchenStatusData["status"]) => {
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

  if (isLoading && !kitchenStatus) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" />
            Loading Kitchen Status...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kitchen Display Status</CardTitle>
        <CardDescription>
          Control the kitchen display visibility. Lock or set maintenance mode to temporarily disable the display.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {kitchenStatus ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-medium">Current Status:</span>
                  {getStatusBadge(kitchenStatus.status)}
                </div>
                <div className="text-sm text-muted-foreground">
                  Last ping: {getLastPingStatus(kitchenStatus.last_ping)}
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {kitchenStatus.status === "locked" ? (
                <Button
                  variant="outline"
                  onClick={() => updateKitchenStatus("active")}
                  className="flex items-center gap-2"
                >
                  <Unlock className="w-4 h-4" />
                  Unlock Kitchen Display
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => updateKitchenStatus("locked")}
                  className="flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  Lock Kitchen Display
                </Button>
              )}

              {kitchenStatus.status === "maintenance" ? (
                <Button
                  variant="outline"
                  onClick={() => updateKitchenStatus("active")}
                  className="flex items-center gap-2"
                >
                  <Power className="w-4 h-4" />
                  End Maintenance
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => updateKitchenStatus("maintenance")}
                  className="flex items-center gap-2"
                >
                  <Wrench className="w-4 h-4" />
                  Set Maintenance Mode
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground">
            Kitchen status not available. The kitchen_status table may need to be initialized.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default KitchenStatusManagement;
