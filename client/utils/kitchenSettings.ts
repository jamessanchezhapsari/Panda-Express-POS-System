/**
 * @fileoverview Kitchen display settings and priority calculation utilities.
 * Manages settings for order priority weights, audio preferences, and prep times.
 * @module utils/kitchenSettings
 */

/** Wok-based dishes that require longer prep time. */
export const BOTTLENECK_ITEMS = [
  "Beijing Beef",
  "Kung Pao Chicken",
  "Honey Walnut Shrimp",
  "Black Pepper Angus Steak",
  "Mushroom Chicken",
  "SweetFire Chicken Breast",
  "String Bean Chicken Breast",
  "Broccoli Beef",
  "Black Pepper Chicken",
  "Honey Sesame Chicken Breast",
];

/** Estimated prep times by category (in minutes). */
export const PREP_TIME_BY_CATEGORY: Record<string, number> = {
  entree: 5,
  side: 3,
  appetizer: 7,
  drink: 1,
  dessert: 2,
};

/** Default prep time for unknown categories. */
export const DEFAULT_PREP_TIME = 4;

/** Bottleneck item additional prep time (in minutes). */
export const BOTTLENECK_PREP_TIME = 3;

/**
 * Priority weights for order sorting.
 * @interface KitchenPriorityWeights
 */
export interface KitchenPriorityWeights {
  /** Score per minute of age. */
  ageWeight: number;
  /** Bonus for dine-in orders. */
  dineInBonus: number;
  /** Bonus for orders with bottleneck items. */
  bottleneckBonus: number;
  /** Multiplier for prep time score. */
  prepTimeMultiplier: number;
}

/**
 * Kitchen display settings.
 * @interface KitchenSettings
 */
export interface KitchenSettings {
  /** Whether audio alerts are enabled. */
  audioEnabled: boolean;
  /** Priority weights for order sorting. */
  priorityWeights: KitchenPriorityWeights;
}

/** Default priority weights configuration. */
export const DEFAULT_PRIORITY_WEIGHTS: KitchenPriorityWeights = {
  ageWeight: 2,
  dineInBonus: 20,
  bottleneckBonus: 15,
  prepTimeMultiplier: 1.5,
};

/** Default kitchen settings. */
export const DEFAULT_KITCHEN_SETTINGS: KitchenSettings = {
  audioEnabled: true,
  priorityWeights: DEFAULT_PRIORITY_WEIGHTS,
};

const STORAGE_KEY = "kitchen-display-settings";

/**
 * Get kitchen settings from localStorage
 */
export function getKitchenSettings(): KitchenSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with defaults to handle missing properties
      return {
        audioEnabled:
          parsed.audioEnabled ?? DEFAULT_KITCHEN_SETTINGS.audioEnabled,
        priorityWeights: {
          ...DEFAULT_PRIORITY_WEIGHTS,
          ...parsed.priorityWeights,
        },
      };
    }
  } catch (e) {
    console.error("Failed to parse kitchen settings:", e);
  }
  return { ...DEFAULT_KITCHEN_SETTINGS };
}

/**
 * Save kitchen settings to localStorage
 */
export function saveKitchenSettings(settings: KitchenSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    // Dispatch storage event for other tabs/components to detect
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: STORAGE_KEY,
        newValue: JSON.stringify(settings),
      })
    );
  } catch (e) {
    console.error("Failed to save kitchen settings:", e);
  }
}

/**
 * Check if audio notifications are enabled
 */
export function isAudioEnabled(): boolean {
  return getKitchenSettings().audioEnabled;
}

/**
 * Get the current priority weights
 */
export function getPriorityWeights(): KitchenPriorityWeights {
  return getKitchenSettings().priorityWeights;
}

/**
 * Check if an item name is a bottleneck item
 */
export function isBottleneckItem(itemName: string): boolean {
  return BOTTLENECK_ITEMS.some((bottleneck) =>
    itemName.toLowerCase().includes(bottleneck.toLowerCase())
  );
}

/**
 * Get estimated prep time for an item based on category
 */
export function getItemPrepTime(
  category: string,
  isBottleneck: boolean
): number {
  const baseTime =
    PREP_TIME_BY_CATEGORY[category.toLowerCase()] ?? DEFAULT_PREP_TIME;
  return isBottleneck ? baseTime + BOTTLENECK_PREP_TIME : baseTime;
}
