/**
 * @fileoverview Kiosk menu items data fetching and caching utilities.
 * Provides functions to fetch and filter menu items for kiosk display.
 * @module data/kioskItems
 */

import { Product } from "@/components/ProductCard";
import { getMenuItemImage } from "../utils/menuImages";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { isPremiumItem } from "@/utils/premiumCalculations";

/**
 * Categories available for quick add selection.
 * @typedef {('sides'|'appetizers'|'drinks'|'entrees')} QuickAddCategory
 */
export type QuickAddCategory = "sides" | "appetizers" | "drinks" | "entrees";

/**
 * Menu item as returned from the backend service.
 * @interface MenuItem
 */
interface MenuItem {
  /** Unique identifier for the menu item. */
  id: number;
  /** Name of the item shown to customers. */
  name: string;
  /** Category assigned by the API, such as entree or side. */
  category: string;
  /** Current price of the item. */
  price: number;
  /** Whether the item is available to order. */
  availability: boolean;
  /** Whether this is a seasonal/limited item. */
  is_seasonal: boolean;
  /** Whether this item has a premium charge. */
  is_premium?: boolean;
  /** Premium charge amount if applicable. */
  premium_charge?: number;
  /** Optional image URL. */
  image_url?: string;
}

/** Re-exported premium check function for backwards compatibility. */
export const isPremiumMenuItem = isPremiumItem;

/** Cached menu items. */
let menuItemsCache: MenuItem[] | null = null;
/** Cache timestamp. */
let cacheTimestamp: number = 0;
/** Cache duration in milliseconds (5 minutes). */
const CACHE_DURATION = 5 * 60 * 1000;

/**
 * Fetches menu items from the database with caching.
 * @returns {Promise<MenuItem[]>} Array of menu items.
 */
export async function fetchMenuItems(): Promise<MenuItem[]> {
  // Check cache first
  const now = Date.now();
  if (menuItemsCache && now - cacheTimestamp < CACHE_DURATION) {
    return menuItemsCache;
  }

  try {
    const response = await authFetch(API_ENDPOINTS.MENU.ALL, {
      credentials: "include",
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.error(
        "Non-OK response when fetching menu items:",
        response.status,
        text?.slice?.(0, 200)
      );
      throw new Error("Failed to fetch menu items");
    }
    // Try to parse JSON, but guard against HTML responses (e.g., index.html served)
    let data: any;
    try {
      data = await response.json();
    } catch (err) {
      const text = await response.text().catch(() => "");
      console.error(
        "Error parsing menu items JSON. Received text:",
        text?.slice?.(0, 500)
      );
      throw err;
    }
    menuItemsCache = data;
    cacheTimestamp = now;
    return data;
  } catch (error) {
    console.error("Error fetching menu items:", error);
    // Fallback to cached data if available
    if (menuItemsCache) {
      return menuItemsCache;
    }
    throw error;
  }
}

// Convert MenuItem to Product format
function menuItemToProduct(item: MenuItem): Product {
  // Map database categories to kiosk categories
  const categoryMap: Record<string, string> = {
    entree: "entrees",
    side: "sides",
    appetizer: "appetizers",
    drink: "drinks",
  };

  // Get description and image based on name
  const descriptions: Record<string, string> = {
    "Orange Chicken": "Our signature sweet and spicy chicken",
    "Beijing Beef": "Crispy beef with bell peppers and onions",
    "Kung Pao Chicken": "Spicy chicken with peanuts and vegetables",
    "Broccoli Beef": "Tender beef and fresh broccoli in ginger soy sauce",
    "Honey Walnut Shrimp": "Tempura shrimp in honey sauce with candied walnuts",
    "Grilled Teriyaki Chicken":
      "Grilled chicken thigh sliced to order with teriyaki sauce",
    "Fried Rice":
      "Steamed rice wok-tossed with eggs, peas, carrots and green onions",
    "Chow Mein": "Stir-fried wheat noodles with onions, celery and cabbage",
    "White Steamed Rice": "Steamed white rice, light and fluffy",
    "Super Greens": "Broccoli, kale and cabbage tossed with garlic broth",
    "Chicken Egg Roll": "Two crispy rolls filled with chicken and veggies",
    "Veggie Spring Roll":
      "Savory cabbage, carrots and mushrooms in a crispy wrap",
    "Cream Cheese Rangoon": "Crispy rangoons filled with cream cheese",
    "Fountain Drink": "22oz Coca-Cola Freestyle beverage",
    "Bottled Water": "Purified 16.9oz bottled water",
  };

  // Validate price to prevent NaN propagation
  // Support numeric strings coming from API and guard against NaN
  const parsedPrice =
    typeof item.price === "string" ? parseFloat(item.price) : item.price;
  const validPrice = Number.isFinite(parsedPrice) ? parsedPrice : 0;

  const parsedPremiumCharge =
    typeof item.premium_charge === "string"
      ? parseFloat(item.premium_charge)
      : item.premium_charge;
  const validPremiumCharge = Number.isFinite(parsedPremiumCharge)
    ? parsedPremiumCharge
    : 1.5;

  return {
    id: item.id.toString(),
    name: item.name,
    description: descriptions[item.name] || `${item.category} item`,
    price: validPrice,
    category: categoryMap[item.category] || item.category,
    image: item.image_url || getMenuItemImage(item.name, item.category),
    availability: item.availability,
    is_seasonal: item.is_seasonal,
    is_premium: item.is_premium || false,
    premium_charge: validPremiumCharge,
  };
}

// Get menu items by category
export async function getMenuItemsByCategory(
  category: string
): Promise<Product[]> {
  try {
    const menuItems = await fetchMenuItems();
    return menuItems
      .filter((item) => item.category === category && item.availability)
      .map(menuItemToProduct);
  } catch (error) {
    console.error(`Error fetching ${category} items:`, error);
    // Return fallback data
    return getFallbackItems(category);
  }
}

// Fallback data in case API fails
function getFallbackItems(category: string): Product[] {
  switch (category) {
    case "side":
      return [
        {
          id: "8",
          name: "Fried Rice",
          description:
            "Steamed rice wok-tossed with eggs, peas, carrots and green onions",
          price: 4.4,
          category: "sides",
          image: getMenuItemImage("Fried Rice"),
        },
        {
          id: "9",
          name: "Chow Mein",
          description:
            "Stir-fried wheat noodles with onions, celery and cabbage",
          price: 4.4,
          category: "sides",
          image: getMenuItemImage("Chow Mein"),
        },
        {
          id: "11",
          name: "White Rice",
          description: "Steamed white rice, light and fluffy",
          price: 4.4,
          category: "sides",
          image: getMenuItemImage("White Steamed Rice"),
        },
        {
          id: "10",
          name: "Super Greens",
          description: "Broccoli, kale and cabbage tossed with garlic broth",
          price: 4.4,
          category: "sides",
          image: getMenuItemImage("Super Greens"),
        },
      ];

    case "entree":
      return [
        {
          id: "1",
          name: "Orange Chicken",
          description: "Our signature sweet and spicy chicken",
          price: 9.2,
          category: "entrees",
          image: getMenuItemImage("Orange Chicken"),
        },
        {
          id: "2",
          name: "Beijing Beef",
          description: "Crispy beef with bell peppers and onions",
          price: 9.2,
          category: "entrees",
          image: getMenuItemImage("Beijing Beef"),
        },
        {
          id: "4",
          name: "Broccoli Beef",
          description: "Tender beef and fresh broccoli in ginger soy sauce",
          price: 9.2,
          category: "entrees",
          image: getMenuItemImage("Broccoli Beef"),
        },
        {
          id: "3",
          name: "Kung Pao Chicken",
          description: "Spicy chicken with peanuts and vegetables",
          price: 9.2,
          category: "entrees",
          image: getMenuItemImage("Kung Pao Chicken"),
        },
        {
          id: "5",
          name: "Honey Walnut Shrimp",
          description: "Tempura shrimp in honey sauce with candied walnuts",
          price: 11.0,
          category: "entrees",
          image: getMenuItemImage("Honey Walnut Shrimp"),
        },
        {
          id: "6",
          name: "Grilled Teriyaki Chicken",
          description:
            "Grilled chicken thigh sliced to order with teriyaki sauce",
          price: 9.2,
          category: "entrees",
          image: getMenuItemImage("Grilled Teriyaki Chicken"),
        },
      ];

    case "appetizer":
      return [
        {
          id: "app-egg-roll",
          name: "Chicken Egg Roll (2)",
          description: "Two crispy rolls filled with chicken and veggies",
          price: 3.2,
          category: "appetizers",
          image: getMenuItemImage("Chicken Egg Roll"),
        },
        {
          id: "app-veggie-roll",
          name: "Veggie Spring Roll (2)",
          description: "Savory cabbage, carrots and mushrooms in a crispy wrap",
          price: 3.0,
          category: "appetizers",
          image: getMenuItemImage("Veggie Spring Roll"),
        },
        {
          id: "app-rangoon",
          name: "Cream Cheese Rangoon (3)",
          description: "Crispy rangoons filled with cream cheese",
          price: 2.9,
          category: "appetizers",
          image: getMenuItemImage("Cream Cheese Rangoon"),
        },
      ];

    case "drink":
      return [
        {
          id: "drink-fountain",
          name: "Fountain Drink",
          description: "22oz Coca-Cola Freestyle beverage",
          price: 2.5,
          category: "drinks",
          image: getMenuItemImage("Fountain Drink"),
        },
        {
          id: "drink-dr-pepper",
          name: "Dr Pepper",
          description: "Classic 20oz Dr Pepper bottle",
          price: 2.9,
          category: "drinks",
          image: getMenuItemImage("Dr Pepper"),
        },
        {
          id: "drink-water",
          name: "Bottled Water",
          description: "Purified 16.9oz bottled water",
          price: 2.2,
          category: "drinks",
          image: getMenuItemImage("Bottled Water"),
        },
      ];

    default:
      return [];
  }
}

// Legacy exports for backward compatibility (will be async)
export const SIDE_ITEMS = getMenuItemsByCategory("side");
export const ENTREE_ITEMS = getMenuItemsByCategory("entree");
export const APPETIZER_ITEMS = getMenuItemsByCategory("appetizer");
export const DRINK_ITEMS = getMenuItemsByCategory("drink");

export const FAMILY_MEAL_ITEMS: Product[] = [
  {
    id: "family-classic",
    name: "Family Meal",
    description: "Feeds 4: 2 large sides & 3 large entrees",
    price: 38.0,
    category: "family",
    image:
      "https://olo-images-live.imgix.net/9e/9edbbda5f34b4658a72a72e47cbc5137.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=39bd15bddc7d4d03087e50b409c042ce",
  },
];
