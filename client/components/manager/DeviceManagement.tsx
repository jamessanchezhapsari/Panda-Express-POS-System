/**
 * @fileoverview Device management component for kiosks, kitchen display, and system settings.
 * Provides a unified interface for managing all POS devices.
 * @module components/manager/DeviceManagement
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { Monitor, ChefHat, Settings, MapPin, Search, Loader2 } from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Button } from "../ui/button";
import { KioskManagement } from "./KioskManagement";
import { KitchenStatusManagement } from "./KitchenStatusManagement";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";

/**
 * Props for the DeviceManagement component.
 * @interface DeviceManagementProps
 */
interface DeviceManagementProps {
  /** Handler for error notifications. */
  onError: (message: string) => void;
  /** Handler for success notifications. */
  onSuccess: (message: string) => void;
}

/**
 * Geocoding search result from Nominatim API.
 * @interface GeocodingResult
 */
interface GeocodingResult {
  /** Full display name of the location. */
  display_name: string;
  /** Latitude coordinate. */
  lat: string;
  /** Longitude coordinate. */
  lon: string;
}

/**
 * System-wide settings configuration.
 * @interface SystemSettings
 */
interface SystemSettings {
  /** Display name of weather location. */
  weather_city: string;
  /** Latitude for weather API. */
  weather_lat: string;
  /** Longitude for weather API. */
  weather_lon: string;
}

/**
 * Device management accordion panel containing:
 * - Kiosk management
 * - Kitchen display management
 * - System settings (weather location)
 *
 * @param {DeviceManagementProps} props - Component props.
 * @returns {JSX.Element} The device management accordion.
 */
export function DeviceManagement({ onError, onSuccess }: DeviceManagementProps) {
  const [settings, setSettings] = useState<SystemSettings>({
    weather_city: "College Station, TX",
    weather_lat: "30.6280",
    weather_lon: "-96.3344",
  });
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // City search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch system settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await authFetch(API_ENDPOINTS.SYSTEM_SETTINGS.ALL, {
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          setSettings({
            weather_city: data.weather_city || "College Station, TX",
            weather_lat: data.weather_lat || "30.6280",
            weather_lon: data.weather_lon || "-96.3344",
          });
          setSearchQuery(data.weather_city || "College Station, TX");
        }
      } catch (err) {
        console.error("Failed to fetch system settings:", err);
      } finally {
        setIsLoadingSettings(false);
      }
    };

    fetchSettings();
  }, []);

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced city search
  const searchCities = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(API_ENDPOINTS.SYSTEM_SETTINGS.GEOCODE_SEARCH(query));
      if (response.ok) {
        const results = await response.json();
        setSearchResults(results);
        setShowDropdown(results.length > 0);
      }
    } catch (err) {
      console.error("City search failed:", err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce search
    searchTimeoutRef.current = setTimeout(() => {
      searchCities(query);
    }, 300);
  };

  const handleSelectCity = async (result: GeocodingResult) => {
    setSearchQuery(result.display_name);
    setShowDropdown(false);
    setSearchResults([]);

    // Save to server
    setIsSaving(true);
    try {
      const response = await authFetch(API_ENDPOINTS.SYSTEM_SETTINGS.UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          weather_city: result.display_name,
          weather_lat: result.lat,
          weather_lon: result.lon,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSettings({
          weather_city: data.weather_city,
          weather_lat: data.weather_lat,
          weather_lon: data.weather_lon,
        });
        onSuccess(`Weather location updated to ${result.display_name}`);
      } else {
        throw new Error("Failed to update settings");
      }
    } catch (err) {
      onError("Failed to update weather location");
      // Revert search query
      setSearchQuery(settings.weather_city);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    setIsSaving(true);
    try {
      const response = await authFetch(API_ENDPOINTS.SYSTEM_SETTINGS.UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          weather_city: "College Station, TX",
          weather_lat: "30.6280",
          weather_lon: "-96.3344",
        }),
      });

      if (response.ok) {
        setSettings({
          weather_city: "College Station, TX",
          weather_lat: "30.6280",
          weather_lon: "-96.3344",
        });
        setSearchQuery("College Station, TX");
        onSuccess("Weather location reset to College Station, TX");
      } else {
        throw new Error("Failed to reset settings");
      }
    } catch (err) {
      onError("Failed to reset weather location");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <Accordion type="multiple" defaultValue={[]} className="w-full">
        {/* Kiosks Section */}
        <AccordionItem value="kiosks" className="border rounded-lg px-4 mb-4 last:border-b">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <Monitor className="w-5 h-5 text-muted-foreground" />
              <div className="text-left">
                <span className="font-semibold">Kiosks</span>
                <p className="text-sm text-muted-foreground font-normal">
                  Manage kiosk devices, status, and remote control
                </p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-4 pb-2">
            <KioskManagement onError={onError} onSuccess={onSuccess} />
          </AccordionContent>
        </AccordionItem>

        {/* Kitchen Display Section */}
        <AccordionItem value="kitchen" className="border rounded-lg px-4 mb-4 last:border-b">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <ChefHat className="w-5 h-5 text-muted-foreground" />
              <div className="text-left">
                <span className="font-semibold">Kitchen Display</span>
                <p className="text-sm text-muted-foreground font-normal">
                  Kitchen display status, audio settings, and priority weights
                </p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-4 pb-2">
            <KitchenStatusManagement onError={onError} onSuccess={onSuccess} />
          </AccordionContent>
        </AccordionItem>

        {/* System Settings Section */}
        <AccordionItem value="settings" className="border rounded-lg px-4 mb-2 last:border-b">
          <AccordionTrigger className="hover:no-underline py-5">
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-muted-foreground" />
              <div className="text-left">
                <span className="font-semibold">System Settings</span>
                <p className="text-sm text-muted-foreground font-normal">
                  Weather location and global POS settings
                </p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Weather Location
                </CardTitle>
                <CardDescription>
                  Set the location for weather display on all kiosks and POS devices.
                  This affects the weather widget shown to customers.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoadingSettings ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading settings...
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="city-search">City</Label>
                      <div className="relative" ref={dropdownRef}>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="city-search"
                            type="text"
                            placeholder="Search for a city..."
                            value={searchQuery}
                            onChange={handleSearchChange}
                            onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                            className="pl-10"
                            disabled={isSaving}
                          />
                          {(isSearching || isSaving) && (
                            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                          )}
                        </div>

                        {/* Dropdown results */}
                        {showDropdown && searchResults.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-60 overflow-auto">
                            {searchResults.map((result, index) => (
                              <button
                                key={index}
                                type="button"
                                className="w-full px-4 py-2 text-left hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-2"
                                onClick={() => handleSelectCity(result)}
                              >
                                <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                                <span className="truncate">{result.display_name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Start typing to search for cities. Select from the dropdown to update.
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium">Current:</span> {settings.weather_city}
                        <br />
                        <span className="text-xs">
                          Coordinates: {parseFloat(settings.weather_lat).toFixed(4)}, {parseFloat(settings.weather_lon).toFixed(4)}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResetToDefault}
                        disabled={isSaving || settings.weather_city === "College Station, TX"}
                      >
                        Reset to Default
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

export default DeviceManagement;
