import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  AlertTriangle,
  MonitorSmartphone,
  Radio,
  RefreshCw,
  Settings2,
  Sparkles,
} from "lucide-react";
import { API_ENDPOINTS } from "../config";
import { Product } from "../types";
import pandaLogo from "../assets/panda-logo.svg";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/components/ui/utils";
import { getMenuItemImage } from "@/utils/menuImages";

type CategoryKey = "combos" | "entrees" | "sides" | "appetizers" | "drinks";

const CATEGORY_META: Record<
  CategoryKey,
  { label: string; tagline: string; accent: string }
> = {
  combos: {
    label: "Signature Combos",
    tagline: "Best value picks",
    accent: "from-amber-500 to-yellow-600",
  },
  entrees: {
    label: "Entrees",
    tagline: "Freshly wok'd classics",
    accent: "from-[#C8102E] to-[#A00E25]",
  },
  sides: {
    label: "Sides",
    tagline: "Staples to pair with any entree",
    accent: "from-amber-400 to-orange-600",
  },
  appetizers: {
    label: "Appetizers",
    tagline: "Shareables & add-ons",
    accent: "from-amber-500 to-amber-700",
  },
  drinks: {
    label: "Drinks",
    tagline: "Fountain & bottled favorites",
    accent: "from-neutral-900 to-neutral-700",
  },
};

const DEFAULT_CATEGORY_VISIBILITY: Record<CategoryKey, boolean> = {
  combos: true,
  entrees: true,
  sides: true,
  appetizers: true,
  drinks: true,
};

const COMBO_IMAGES: Record<number, string> = {
  1: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
  2: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
  3: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  4: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
};

type BoardStatus = "idle" | "loading" | "live" | "error";

const THEME_CHOICES = [
  { id: "classic", label: "Panda Red", gradient: "from-[#C8102E] to-[#A00E25]" },
  { id: "sunset", label: "Golden Hour", gradient: "from-amber-500 to-yellow-600" },
  { id: "noir", label: "Midnight", gradient: "from-neutral-900 to-black" },
] as const;

interface MenuBoardProduct extends Product {
  availability?: boolean;
}

export function MenuBoardPage() {
  const [products, setProducts] = useState<MenuBoardProduct[]>([]);
  const [status, setStatus] = useState<BoardStatus>("idle");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(15_000);
  const [showUnavailable, setShowUnavailable] = useState(false);
  const [highlightPopular, setHighlightPopular] = useState(true);
  const [categoryVisibility, setCategoryVisibility] = useState<Record<CategoryKey, boolean>>(
    DEFAULT_CATEGORY_VISIBILITY,
  );
  const [theme, setTheme] = useState<(typeof THEME_CHOICES)[number]["id"]>("classic");
  const [highContrast, setHighContrast] = useState(false);

  const normalizeCategory = (cat: string): CategoryKey => {
    const map: Record<string, CategoryKey> = {
      side: "sides",
      sides: "sides",
      entree: "entrees",
      entrees: "entrees",
      appetizer: "appetizers",
      appetizers: "appetizers",
      drink: "drinks",
      drinks: "drinks",
      combo: "combos",
      combos: "combos",
    };
    return map[cat?.toLowerCase()] ?? "entrees";
  };

  const fetchMenu = useCallback(
    async (signal?: AbortSignal) => {
      setStatus((prev) => (prev === "live" ? "live" : "loading"));
      setError(null);

      try {
        const [menuResponse, comboResponse] = await Promise.all([
          fetch(API_ENDPOINTS.MENU.ALL, { credentials: "include", signal }),
          fetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include", signal }),
        ]);

        if (!menuResponse.ok) {
          throw new Error("Failed to load menu items.");
        }

        const menuItems = await menuResponse.json();

        let comboProducts: Product[] = [];
        if (comboResponse.ok) {
          const comboTypes = await comboResponse.json();
          comboProducts = comboTypes
            .filter((combo: any) => combo.id !== 5 && combo.id !== "5")
            .map(
              (combo: any): Product => ({
                id: `combo${combo.id}`,
                name: combo.name,
                description: `${combo.num_sides} Side${combo.num_sides > 1 ? "s" : ""} & ${
                  combo.num_entrees
                } Entree${combo.num_entrees > 1 ? "s" : ""}`,
                price: Number(combo.base_price),
                category: "combos",
                image: COMBO_IMAGES[combo.id] || COMBO_IMAGES[1],
                popular: true,
                comboConfig: {
                  num_entrees: combo.num_entrees,
                  num_sides: combo.num_sides,
                },
              }),
            );
        }

        const normalized: MenuBoardProduct[] = menuItems
          .filter((item: any) => item)
          .map(
            (item: any): MenuBoardProduct => ({
              id: String(item.id),
              name: item.name,
              description: item.description || `Delicious ${item.name}`,
              price: Number(item.price),
              category: normalizeCategory(item.category),
              image: item.image || getMenuItemImage(item.name),
              popular: Boolean(item.popular),
              availability: item.availability ?? true,
            }),
          );

        setProducts([...comboProducts, ...normalized]);
        setLastUpdated(new Date());
        setStatus("live");
      } catch (err) {
        if (signal?.aborted) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Unable to load menu.");
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchMenu(controller.signal);
    return () => controller.abort();
  }, [fetchMenu]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchMenu(), refreshInterval);
    return () => clearInterval(id);
  }, [autoRefresh, refreshInterval, fetchMenu]);

  const visibleProducts = useMemo(
    () =>
      products.filter(
        (item) =>
          categoryVisibility[item.category as CategoryKey] &&
          (showUnavailable || item.availability !== false),
      ),
    [products, categoryVisibility, showUnavailable],
  );

  const grouped = useMemo(() => {
    return (Object.keys(CATEGORY_META) as CategoryKey[]).reduce(
      (acc, key) => ({
        ...acc,
        [key]: visibleProducts
          .filter((item) => item.category === key)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }),
      {} as Record<CategoryKey, MenuBoardProduct[]>,
    );
  }, [visibleProducts]);

  const statusColor =
    status === "live"
      ? "bg-emerald-400"
      : status === "loading"
        ? "bg-amber-400"
        : status === "error"
          ? "bg-red-500"
          : "bg-gray-300";

  const refreshSeconds = Math.max(5, Math.round(refreshInterval / 1000));
  const currentTheme = THEME_CHOICES.find((t) => t.id === theme) ?? THEME_CHOICES[0];

  return (
    <div
      className={cn(
        "kiosk min-h-screen bg-neutral-50 text-neutral-900",
        highContrast && "high-contrast",
        theme === "noir" && !highContrast ? "bg-neutral-950 text-white" : "",
      )}
    >
      <header
        className={clsx(
          "relative shadow-lg text-white",
          "bg-gradient-to-r",
          currentTheme.gradient,
        )}
      >
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-lg">
              <img src={pandaLogo} alt="Panda Express" className="w-9 h-9 rounded-full object-cover" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-white/80">Live menu board</p>
              <h1 className="text-2xl font-bold leading-tight">Overhead Ordering Display</h1>
              <p className="text-sm text-white/80">Mirrors the kiosk look & feel in real-time</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 backdrop-blur">
              <span className={clsx("w-2.5 h-2.5 rounded-full animate-pulse", statusColor)} />
              <span className="text-sm font-semibold">
                {status === "live" && "Live"}
                {status === "loading" && "Syncing"}
                {status === "error" && "Offline"}
                {status === "idle" && "Idle"}
              </span>
              {lastUpdated && (
                <span className="text-xs text-white/80">
                  Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>
            <Button
              variant="secondary"
              size="lg"
              className="bg-white text-[#C8102E] hover:bg-white/90"
              onClick={() => fetchMenu()}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh now
            </Button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-[3fr_1fr] gap-6 p-6">
        <ScrollArea className="h-[calc(100vh-9rem)]">
          <div className="space-y-4">
            {(Object.keys(CATEGORY_META) as CategoryKey[])
              .filter((key) => categoryVisibility[key])
              .map((key) => {
                const items = grouped[key] || [];
                const meta = CATEGORY_META[key];
                return (
                  <section
                    key={key}
                    className="rounded-3xl border border-white/50 bg-white/80 backdrop-blur shadow-lg overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-5 py-4 border-b border-white/60">
                      <div className="flex items-center gap-3">
                        <div
                          className={clsx(
                            "w-12 h-12 rounded-2xl bg-gradient-to-br shadow-lg flex items-center justify-center text-white font-bold",
                            meta.accent,
                          )}
                        >
                          {meta.label.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h2 className="text-xl font-semibold tracking-tight">{meta.label}</h2>
                          <p className="text-sm text-neutral-500">{meta.tagline}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-neutral-600">
                        {highlightPopular && (
                          <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            <Sparkles className="w-4 h-4" />
                            Popular highlighted
                          </span>
                        )}
                        {!items.length && <span className="text-neutral-400">No items to display</span>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3 p-4">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className={clsx(
                            "rounded-2xl border border-neutral-100/70 bg-white/90 shadow-sm p-4 flex flex-col gap-3 transition-all",
                            highlightPopular && item.popular ? "ring-2 ring-amber-400 shadow-amber-200/50" : "",
                            item.availability === false ? "opacity-50 grayscale" : "",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-lg font-semibold leading-snug">{item.name}</p>
                              <p className="text-sm text-neutral-500 line-clamp-2">{item.description}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold tracking-tight">
                                ${item.price.toFixed(2)}
                              </p>
                              <Badge variant={item.availability === false ? "destructive" : "secondary"}>
                                {item.availability === false ? "Sold out" : "Available"}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs text-neutral-500">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-neutral-100 text-neutral-700">
                                <MonitorSmartphone className="w-3 h-3" />
                                {item.category}
                              </span>
                              {item.popular && highlightPopular && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 text-amber-700 font-semibold">
                                  <Sparkles className="w-3 h-3" />
                                  Crowd favorite
                                </span>
                              )}
                            </div>
                            {item.availability === false && (
                              <span className="text-red-600 font-semibold flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Hidden from kiosk
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
          </div>
        </ScrollArea>

        <div className="space-y-4 h-[calc(100vh-9rem)]">
          <Card className="bg-white/80 backdrop-blur shadow-lg border-white/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-primary" />
                Display controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SettingRow
                title="Auto refresh"
                description={`Keeps the board live every ${refreshSeconds}s`}
                control={
                  <Switch checked={autoRefresh} onCheckedChange={(checked) => setAutoRefresh(Boolean(checked))} />
                }
              />
              <SettingRow
                title="Show unavailable items"
                description="Keep sold-out items visible but dimmed"
                control={
                  <Switch
                    checked={showUnavailable}
                    onCheckedChange={(checked) => setShowUnavailable(Boolean(checked))}
                  />
                }
              />
              <SettingRow
                title="Highlight popular"
                description="Glow ring and badge for crowd favorites"
                control={
                  <Switch
                    checked={highlightPopular}
                    onCheckedChange={(checked) => setHighlightPopular(Boolean(checked))}
                  />
                }
              />
              <SettingRow
                title="High contrast mode"
                description="Uses kiosk accessibility styling"
                control={
                  <Switch
                    checked={highContrast}
                    onCheckedChange={(checked) => setHighContrast(Boolean(checked))}
                  />
                }
              />

              <div className="pt-2">
                <p className="text-sm font-semibold mb-1">Refresh cadence</p>
                <Slider
                  value={[refreshSeconds]}
                  min={5}
                  max={60}
                  onValueChange={(value) => setRefreshInterval(value[0] * 1000)}
                />
                <div className="flex justify-between text-xs text-neutral-500 mt-2">
                  <span>5s</span>
                  <span>{refreshSeconds}s</span>
                  <span>60s</span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <p className="text-sm font-semibold">Theme</p>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_CHOICES.map((choice) => (
                    <button
                      key={choice.id}
                      className={clsx(
                        "rounded-xl border border-neutral-200 px-3 py-2 text-left text-sm transition hover:border-primary",
                        choice.id === theme ? "ring-2 ring-primary border-primary" : "",
                      )}
                      onClick={() => setTheme(choice.id)}
                    >
                      <span
                        className={clsx(
                          "block h-6 w-full rounded-full bg-gradient-to-r mb-2",
                          choice.gradient,
                        )}
                      />
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur shadow-lg border-white/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-primary" />
                Categories shown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(Object.keys(CATEGORY_META) as CategoryKey[]).map((key) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{CATEGORY_META[key].label}</p>
                    <p className="text-xs text-neutral-500">{CATEGORY_META[key].tagline}</p>
                  </div>
                  <Switch
                    checked={categoryVisibility[key]}
                    onCheckedChange={(checked) =>
                      setCategoryVisibility((prev) => ({ ...prev, [key]: Boolean(checked) }))
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {error && (
            <Card className="bg-red-50 border-red-200 text-red-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Live updates paused
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => fetchMenu()}
                >
                  Try again
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-neutral-500">{description}</p>
      </div>
      {control}
    </div>
  );
}

export default MenuBoardPage;
