import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, MonitorSmartphone, RefreshCw, Sparkles } from "lucide-react";
import { API_ENDPOINTS } from "../config";
import { Product } from "../types";
import pandaLogo from "../assets/panda-logo.svg";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/components/ui/utils";
import { getMenuItemImage } from "@/utils/menuImages";
import {
  CATEGORY_META,
  DEFAULT_CATEGORY_VISIBILITY,
  CategoryKey,
  MenuBoardSettings,
  THEME_CHOICES,
  loadMenuBoardSettings,
  subscribeToMenuBoardSettings,
} from "@/utils/menuBoardSettings";

const COMBO_IMAGES: Record<number, string> = {
  1: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
  2: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
  3: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  4: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
};

type BoardStatus = "idle" | "loading" | "live" | "error";

interface MenuBoardProduct extends Product {
  availability?: boolean;
}

export function MenuBoardPage() {
  const [products, setProducts] = useState<MenuBoardProduct[]>([]);
  const [status, setStatus] = useState<BoardStatus>("idle");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<MenuBoardSettings>(() => loadMenuBoardSettings());

  const normalizeCategory = (cat: string) => {
    const map: Record<string, keyof typeof DEFAULT_CATEGORY_VISIBILITY> = {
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
    const unsubscribe = subscribeToMenuBoardSettings((incoming) => setSettings(incoming));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!settings.autoRefresh) return;
    const id = setInterval(() => fetchMenu(), settings.refreshInterval);
    return () => clearInterval(id);
  }, [settings.autoRefresh, settings.refreshInterval, fetchMenu]);

  const visibleProducts = useMemo(
    () =>
      products.filter(
        (item) =>
          settings.categoryVisibility[item.category as keyof typeof DEFAULT_CATEGORY_VISIBILITY] &&
          (settings.showUnavailable || item.availability !== false),
      ),
    [products, settings.categoryVisibility, settings.showUnavailable],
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
  const currentTheme = THEME_CHOICES.find((t) => t.id === settings.theme) ?? THEME_CHOICES[0];

  return (
    <div
      className={cn(
        "kiosk min-h-screen bg-neutral-50 text-neutral-900",
        settings.highContrast && "high-contrast",
        settings.theme === "noir" && !settings.highContrast ? "bg-neutral-950 text-white" : "",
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

      <div className="p-6">
        <ScrollArea className="h-[calc(100vh-9rem)]">
          <div className="space-y-4">
            {(Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[])
              .filter((key) => settings.categoryVisibility[key])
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
                        {settings.highlightPopular && (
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
                            settings.highlightPopular && item.popular
                              ? "ring-2 ring-amber-400 shadow-amber-200/50"
                              : "",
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
                              {item.popular && settings.highlightPopular && (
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

            {error && (
              <div className="rounded-3xl bg-red-50 border border-red-200 text-red-800 p-6 shadow-lg">
                <div className="flex items-center gap-2 text-lg font-semibold mb-2">
                  <AlertTriangle className="w-5 h-5" />
                  Live updates paused
                </div>
                <p className="text-sm">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => fetchMenu()}
                >
                  Try again
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

export default MenuBoardPage;
