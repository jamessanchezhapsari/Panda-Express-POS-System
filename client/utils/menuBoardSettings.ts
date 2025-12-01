export type CategoryKey = "combos" | "entrees" | "sides" | "appetizers" | "drinks";

export const CATEGORY_META: Record<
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

export const DEFAULT_CATEGORY_VISIBILITY: Record<CategoryKey, boolean> = {
  combos: true,
  entrees: true,
  sides: true,
  appetizers: true,
  drinks: true,
};

export const THEME_CHOICES = [
  { id: "classic", label: "Panda Red", gradient: "from-[#C8102E] to-[#A00E25]" },
  { id: "sunset", label: "Golden Hour", gradient: "from-amber-500 to-yellow-600" },
  { id: "noir", label: "Midnight", gradient: "from-neutral-900 to-black" },
] as const;

export type MenuBoardThemeId = (typeof THEME_CHOICES)[number]["id"];

export interface MenuBoardSettings {
  autoRefresh: boolean;
  refreshInterval: number; // ms
  showUnavailable: boolean;
  highlightPopular: boolean;
  categoryVisibility: Record<CategoryKey, boolean>;
  theme: MenuBoardThemeId;
  highContrast: boolean;
}

export const DEFAULT_SETTINGS: MenuBoardSettings = {
  autoRefresh: true,
  refreshInterval: 15_000,
  showUnavailable: false,
  highlightPopular: true,
  categoryVisibility: DEFAULT_CATEGORY_VISIBILITY,
  theme: "classic",
  highContrast: false,
};

const STORAGE_KEY = "menu-board-settings";

const clampInterval = (ms: number) => Math.min(60_000, Math.max(5_000, ms));

const sanitizeSettings = (raw: Partial<MenuBoardSettings>): MenuBoardSettings => {
  return {
    autoRefresh: raw.autoRefresh ?? DEFAULT_SETTINGS.autoRefresh,
    refreshInterval: clampInterval(raw.refreshInterval ?? DEFAULT_SETTINGS.refreshInterval),
    showUnavailable: raw.showUnavailable ?? DEFAULT_SETTINGS.showUnavailable,
    highlightPopular: raw.highlightPopular ?? DEFAULT_SETTINGS.highlightPopular,
    categoryVisibility: {
      ...DEFAULT_CATEGORY_VISIBILITY,
      ...(raw.categoryVisibility ?? {}),
    },
    theme: raw.theme ?? DEFAULT_SETTINGS.theme,
    highContrast: raw.highContrast ?? DEFAULT_SETTINGS.highContrast,
  };
};

export function loadMenuBoardSettings(): MenuBoardSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(stored) as Partial<MenuBoardSettings>;
    return sanitizeSettings(parsed);
  } catch (err) {
    console.warn("[MenuBoardSettings] Failed to load settings, using defaults", err);
    return DEFAULT_SETTINGS;
  }
}

export function saveMenuBoardSettings(next: MenuBoardSettings) {
  if (typeof window === "undefined") return;
  const sanitized = sanitizeSettings(next);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
}

export function subscribeToMenuBoardSettings(
  onChange: (settings: MenuBoardSettings) => void,
) {
  if (typeof window === "undefined") return () => {};
  const handler = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || event.newValue === null) return;
    try {
      const parsed = JSON.parse(event.newValue) as Partial<MenuBoardSettings>;
      onChange(sanitizeSettings(parsed));
    } catch (err) {
      console.warn("[MenuBoardSettings] Failed to parse incoming settings", err);
    }
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
