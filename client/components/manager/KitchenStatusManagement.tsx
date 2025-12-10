/**
 * @fileoverview Kitchen display status management component.
 * Controls kitchen display lock state and priority settings.
 * @module components/manager/KitchenStatusManagement
 */

import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Lock, Unlock, Wrench, Power, RefreshCw, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useManagerWebSocket } from "../../hooks/useManagerWebSocket";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import { Slider } from "../ui/slider";
import {
  getKitchenSettings,
  saveKitchenSettings,
  KitchenSettings,
  KitchenPriorityWeights,
  DEFAULT_KITCHEN_SETTINGS,
  DEFAULT_PRIORITY_WEIGHTS,
} from "../../utils/kitchenSettings";
import { playTestSound } from "../../utils/kitchenAudio";

/**
 * Kitchen display status data from the API.
 * @interface KitchenStatusData
 */
export interface KitchenStatusData {
  /** Status record ID. */
  id: number;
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
 * Props for the KitchenStatusManagement component.
 * @interface KitchenStatusManagementProps
 */
interface KitchenStatusManagementProps {
  /** Handler for error notifications. */
  onError: (message: string) => void;
  /** Handler for success notifications. */
  onSuccess: (message: string) => void;
}

/**
 * Kitchen display management panel for the manager dashboard.
 * Provides controls for:
 * - Viewing and changing kitchen display status
 * - Configuring audio settings
 * - Adjusting priority weights for order sorting
 *
 * @param {KitchenStatusManagementProps} props - Component props.
 * @returns {JSX.Element} The kitchen status management panel.
 */
export function KitchenStatusManagement({ onError, onSuccess }: KitchenStatusManagementProps) {
  const [kitchenStatus, setKitchenStatus] = useState<KitchenStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Kitchen display settings state
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [priorityWeights, setPriorityWeights] = useState<KitchenPriorityWeights>(DEFAULT_PRIORITY_WEIGHTS);

  // Load settings on mount
  useEffect(() => {
    const settings = getKitchenSettings();
    setAudioEnabled(settings.audioEnabled);
    setPriorityWeights(settings.priorityWeights);
  }, []);

  // Save settings when they change
  const updateSettings = (newAudioEnabled: boolean, newWeights: KitchenPriorityWeights) => {
    const settings: KitchenSettings = {
      audioEnabled: newAudioEnabled,
      priorityWeights: newWeights,
    };
    saveKitchenSettings(settings);
    onSuccess("Kitchen display settings updated");
  };

  const handleAudioToggle = (enabled: boolean) => {
    setAudioEnabled(enabled);
    updateSettings(enabled, priorityWeights);
  };

  const handleWeightChange = (key: keyof KitchenPriorityWeights, value: number) => {
    const newWeights = { ...priorityWeights, [key]: value };
    setPriorityWeights(newWeights);
    updateSettings(audioEnabled, newWeights);
  };

  const resetToDefaults = () => {
    setAudioEnabled(DEFAULT_KITCHEN_SETTINGS.audioEnabled);
    setPriorityWeights(DEFAULT_PRIORITY_WEIGHTS);
    updateSettings(DEFAULT_KITCHEN_SETTINGS.audioEnabled, DEFAULT_PRIORITY_WEIGHTS);
  };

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
    <>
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

    {/* Audio & Priority Settings Card */}
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Kitchen Display Settings</CardTitle>
        <CardDescription>
          Configure audio notifications and order priority weights for the kitchen display.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Audio Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="audio-toggle" className="text-base font-medium">
              Audio Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              Play sounds for new orders and completed orders
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => playTestSound()}
              className="flex items-center gap-1"
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              Test
            </Button>
            <Switch
              id="audio-toggle"
              checked={audioEnabled}
              onCheckedChange={handleAudioToggle}
            />
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-base font-medium">Priority Queue Weights</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={resetToDefaults}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Defaults
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Adjust how orders are prioritized in the kitchen queue. Higher values increase the importance of each factor.
          </p>

          <div className="space-y-6">
            {/* Age Weight */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="age-weight" className="text-sm">
                  Age Weight (points per minute)
                </Label>
                <span className="text-sm font-medium w-12 text-right">{priorityWeights.ageWeight}</span>
              </div>
              <Slider
                id="age-weight"
                min={0}
                max={10}
                step={0.5}
                value={[priorityWeights.ageWeight]}
                onValueChange={([value]) => handleWeightChange("ageWeight", value)}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                How much older orders are prioritized over newer ones
              </p>
            </div>

            {/* Dine-In Bonus */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="dinein-bonus" className="text-sm">
                  Dine-In Urgency Bonus
                </Label>
                <span className="text-sm font-medium w-12 text-right">{priorityWeights.dineInBonus}</span>
              </div>
              <Slider
                id="dinein-bonus"
                min={0}
                max={50}
                step={5}
                value={[priorityWeights.dineInBonus]}
                onValueChange={([value]) => handleWeightChange("dineInBonus", value)}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Extra priority for dine-in orders (customers waiting at table)
              </p>
            </div>

            {/* Bottleneck Bonus */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="bottleneck-bonus" className="text-sm">
                  Bottleneck Item Bonus
                </Label>
                <span className="text-sm font-medium w-12 text-right">{priorityWeights.bottleneckBonus}</span>
              </div>
              <Slider
                id="bottleneck-bonus"
                min={0}
                max={50}
                step={5}
                value={[priorityWeights.bottleneckBonus]}
                onValueChange={([value]) => handleWeightChange("bottleneckBonus", value)}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Extra priority for orders with wok items (Beijing Beef, Kung Pao, etc.)
              </p>
            </div>

            {/* Prep Time Multiplier */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="prep-multiplier" className="text-sm">
                  Prep Time Multiplier
                </Label>
                <span className="text-sm font-medium w-12 text-right">{priorityWeights.prepTimeMultiplier.toFixed(1)}x</span>
              </div>
              <Slider
                id="prep-multiplier"
                min={0}
                max={5}
                step={0.5}
                value={[priorityWeights.prepTimeMultiplier]}
                onValueChange={([value]) => handleWeightChange("prepTimeMultiplier", value)}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                How much estimated prep time affects priority (longer prep = higher priority)
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    </>
  );
}

export default KitchenStatusManagement;
