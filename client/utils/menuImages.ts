/**
 * @fileoverview Menu item image mappings and utilities.
 * Maps menu item names to their image URLs from Panda Express CDN and local assets.
 * @module utils/menuImages
 */

// Resolve local assets with Vite so they get copied/hashed at build time
const PandaFountainDrink = new URL(
  "../assets/PandaFountainDrink.png",
  import.meta.url
).href;

const GingerbreadCreamCheeseRangoon = new URL(
  "../assets/gingerbread-cream-cheese-rangoon.jpg",
  import.meta.url
).href;

/** @constant {string} Default image URL for entrees */
const DefaultEntree = "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png"
/** @constant {string} Default image URL for sides */
const DefaultSide = "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_WhiteSteamedRice.png"
/** @constant {string} Default image URL for appetizers */
const DefaultAppetizer = "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
/** @constant {string} Default image URL for drinks */
const DefaultDrink = PandaFountainDrink;

/**
 * Static mapping of menu item names to their image URLs.
 * @constant
 * @type {Object.<string, string>}
 */
export const menuImageMap: { [key: string]: string } = {
  // Entrees
  "Orange Chicken":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png",
  "Beijing Beef":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BeijingBeef.png",
  "Kung Pao Chicken":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_KungPaoChicken.png",
  "Mushroom Chicken":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_MushroomChicken.png",
  "Broccoli Beef":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BroccoliBeef.png",
  "Honey Sesame Chicken Breast":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/ChickenBreast_HoneySesameChickenBreast.png",
  "Grilled Teriyaki Chicken":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_GrilledTeriyakiChicken.png",
  "Honey Walnut Shrimp":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Seafood_HoneyWalnutShrimp.png",
  "Black Pepper Chicken":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_BlackPepperChicken.png",
  "String Bean Chicken Breast":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/ChickenBreast_StringBeanChickenBreast.png",

  // Sides
  "White Steamed Rice":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_WhiteSteamedRice.png",
  "Fried Rice":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png",
  "Chow Mein":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_ChowMein.png",
  "Super Greens":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Vegetables_SuperGreens.png",

  // Appetizers
  "Chicken Egg Roll":
    "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160",
  "Veggie Spring Roll":
    "https://olo-images-live.imgix.net/18/183834b8a35a4737a73a28421f68b4f0.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=0d4be7c417ec1998251da41d5bfe13fb",
  "Cream Cheese Rangoon":
    "https://olo-images-live.imgix.net/fe/fef7db209d7d41e6ae065af16afa1577.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=f14d518edf4e7ee0fd22b4d3cddc59b8",
  "Gingerbread Cream Cheese Rangoon": GingerbreadCreamCheeseRangoon,

  // Drinks
  "Fountain Drink": PandaFountainDrink,
  "Bottled Water":
    "https://olo-images-live.imgix.net/02/02c37c0783f44e95bb99e3df9d8a33dc.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=b45bf71487256a41c2b36b012a33cd4a",
  "Dr Pepper":
    "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172",
  "Coca Cola":
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_CocaCola.png",
  Sprite:
    "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_Sprite.png",

  // Add more items as needed
};

/**
 * Gets the image URL for a menu item by name with fallback to category defaults.
 * Supports fuzzy matching and case-insensitive lookups.
 *
 * @param {string} itemName - The name of the menu item.
 * @param {string} [category] - Optional category for fallback (entree, side, appetizer, drink).
 * @returns {string} The image URL for the item or a category-appropriate default.
 *
 * @example
 * getMenuItemImage("Orange Chicken"); // Returns Orange Chicken image URL
 * getMenuItemImage("Unknown Item", "entree"); // Returns default entree image
 */
export function getMenuItemImage(itemName: string, category?: string): string {
  // Normalize helper for fuzzy matching
  const normalized = itemName?.toLowerCase().trim() || "";

  // Explicit fuzzy matches before exact map
  if (normalized.includes("fountain")) {
    return PandaFountainDrink;
  }

  // Try exact match first
  if (menuImageMap[itemName]) {
    return menuImageMap[itemName];
  }

  // Try case-insensitive match
  const lowerName = normalized;
  const matchedKey = Object.keys(menuImageMap).find(
    key => key.toLowerCase() === lowerName
  );
  if (matchedKey) return menuImageMap[matchedKey];

  // Default fallback image depends on the item category
  const cat = category?.toLocaleLowerCase();

  if (cat === "entree") return DefaultEntree;
  if (cat === "side") return DefaultSide;
  if (cat === "appetizer") return DefaultAppetizer;
  if (cat === "drink") return DefaultDrink;

  return DefaultEntree;
}
