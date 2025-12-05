/**
 * Kitchen Settings Utility
 * Manages kitchen display settings including priority weights and audio preferences
 */

// Hardcoded bottleneck items - wok-based dishes that require longer prep time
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

// Estimated prep times by category (in minutes)
export const PREP_TIME_BY_CATEGORY: Record<string, number> = {
  entree: 5,
  side: 3,
  appetizer: 7,
  drink: 1,
  dessert: 2,
};

// Default prep time for unknown categories
export const DEFAULT_PREP_TIME = 4;

// Bottleneck item additional prep time (in minutes)
export const BOTTLENECK_PREP_TIME = 3;

export interface KitchenPriorityWeights {
  ageWeight: number; // Score per minute of age
  dineInBonus: number; // Bonus for dine-in orders
  bottleneckBonus: number; // Bonus for orders with bottleneck items
  prepTimeMultiplier: number; // Multiplier for prep time score
}

export interface KitchenSettings {
  audioEnabled: boolean;
  priorityWeights: KitchenPriorityWeights;
}

// Default priority weights
export const DEFAULT_PRIORITY_WEIGHTS: KitchenPriorityWeights = {
  ageWeight: 2, // 2 points per minute
  dineInBonus: 20, // 20 point bonus for dine-in
  bottleneckBonus: 15, // 15 point bonus for bottleneck items
  prepTimeMultiplier: 1.5, // 1.5x multiplier for prep time
};

// Default settings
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
