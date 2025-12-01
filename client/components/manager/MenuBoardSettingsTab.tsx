import { useMemo, useState } from "react";
import { Sparkles, RefreshCw, MonitorSmartphone, Undo2, ExternalLink, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CATEGORY_META,
  DEFAULT_SETTINGS,
  MenuBoardSettings,
  THEME_CHOICES,
  loadMenuBoardSettings,
  saveMenuBoardSettings,
} from "@/utils/menuBoardSettings";

type CategoryKey = keyof typeof CATEGORY_META;

export function MenuBoardSettingsTab() {
  const [settings, setSettings] = useState<MenuBoardSettings>(() => loadMenuBoardSettings());
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const refreshSeconds = useMemo(
    () => Math.max(5, Math.round(settings.refreshInterval / 1000)),
    [settings.refreshInterval],
  );

  const updateSettings = (partial: Partial<MenuBoardSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...partial };
      saveMenuBoardSettings(next);
      setLastSaved(new Date());
      return next;
    });
  };

  const updateCategoryVisibility = (key: CategoryKey, value: boolean) => {
    updateSettings({
      categoryVisibility: {
        ...settings.categoryVisibility,
        [key]: value,
      },
    });
  };

  const resetSettings = () => {
    saveMenuBoardSettings(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
    setLastSaved(new Date());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <MonitorSmartphone className="w-5 h-5" />
            Menu board controls
          </h2>
          <p className="text-muted-foreground">
            Adjust what appears on the overhead display. Changes sync live to the /menu-board page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" asChild>
            <a href="/menu-board" target="_blank" rel="noreferrer">
              <Eye className="w-4 h-4 mr-2" />
              Open menu board
            </a>
          </Button>
          <Button variant="outline" onClick={resetSettings}>
            <Undo2 className="w-4 h-4 mr-2" />
            Reset to defaults
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Live update cadence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Auto refresh</p>
                <p className="text-xs text-muted-foreground">Keeps menu in sync with POS</p>
              </div>
              <Switch
                checked={settings.autoRefresh}
                onCheckedChange={(checked) => updateSettings({ autoRefresh: Boolean(checked) })}
              />
            </div>
            <div>
              <p className="text-sm font-semibold">Refresh interval</p>
              <p className="text-xs text-muted-foreground mb-3">Every {refreshSeconds} seconds</p>
              <Slider
                value={[refreshSeconds]}
                min={5}
                max={60}
                onValueChange={(value) => updateSettings({ refreshInterval: value[0] * 1000 })}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>5s</span>
                <span>{refreshSeconds}s</span>
                <span>60s</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Presentation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Highlight popular</p>
                <p className="text-xs text-muted-foreground">Glow ring & badge on hero items</p>
              </div>
              <Switch
                checked={settings.highlightPopular}
                onCheckedChange={(checked) => updateSettings({ highlightPopular: Boolean(checked) })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Show unavailable</p>
                <p className="text-xs text-muted-foreground">Dim but keep visible when sold out</p>
              </div>
              <Switch
                checked={settings.showUnavailable}
                onCheckedChange={(checked) => updateSettings({ showUnavailable: Boolean(checked) })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">High contrast</p>
                <p className="text-xs text-muted-foreground">Uses kiosk accessibility palette</p>
              </div>
              <Switch
                checked={settings.highContrast}
                onCheckedChange={(checked) => updateSettings({ highContrast: Boolean(checked) })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4" />
              Category visibility
            </CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-3">
            {(Object.keys(CATEGORY_META) as CategoryKey[]).map((key) => (
              <div key={key} className="flex items-center justify-between rounded-lg border px-3 py-3">
                <div>
                  <p className="text-sm font-semibold">{CATEGORY_META[key].label}</p>
                  <p className="text-xs text-muted-foreground">{CATEGORY_META[key].tagline}</p>
                </div>
                <Switch
                  checked={settings.categoryVisibility[key]}
                  onCheckedChange={(checked) => updateCategoryVisibility(key, Boolean(checked))}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Theme
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {THEME_CHOICES.map((choice) => (
                <button
                  key={choice.id}
                  className="rounded-xl border px-3 py-2 text-left text-sm hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  onClick={() => updateSettings({ theme: choice.id })}
                >
                  <span
                    className={`block h-6 w-full rounded-full bg-gradient-to-r mb-2 ${choice.gradient}`}
                  />
                  <div className="flex items-center gap-2">
                    <span>{choice.label}</span>
                    {settings.theme === choice.id && <Badge>Active</Badge>}
                  </div>
                </button>
              ))}
            </div>
            {lastSaved && (
              <p className="text-xs text-muted-foreground">
                Saved at {lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
