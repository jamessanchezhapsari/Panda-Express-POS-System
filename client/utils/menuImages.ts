// Menu item image mappings
// Maps menu item names to their image URLs
// Using proxy to bypass CDN referrer restrictions

const CDN_BASE = "/api/images";

export const menuImageMap: { [key: string]: string } = {
  // Entrees
  "Orange Chicken": `${CDN_BASE}/Chicken_OrangeChicken.png`,
  "Beijing Beef": `${CDN_BASE}/Beef_BeijingBeef.png`,
  "Kung Pao Chicken": `${CDN_BASE}/Chicken_KungPaoChicken.png`,
  "Mushroom Chicken": `${CDN_BASE}/Chicken_MushroomChicken.png`,
  "Broccoli Beef": `${CDN_BASE}/Beef_BroccoliBeef.png`,
  "SweetFire Chicken Breast": `${CDN_BASE}/Chicken_SweetFireChickenBreast.png`,
  "Grilled Teriyaki Chicken": `${CDN_BASE}/Chicken_GrilledTeriyakiChicken.png`,
  "Honey Walnut Shrimp": `${CDN_BASE}/Seafood_HoneyWalnutShrimp.png`,
  "Black Pepper Chicken": `${CDN_BASE}/Chicken_BlackPepperChicken.png`,
  "String Bean Chicken Breast": `${CDN_BASE}/Chicken_StringBeanChickenBreast.png`,

  // Sides
  "White Steamed Rice": `${CDN_BASE}/Side_WhiteRice.png`,
  "Fried Rice": `${CDN_BASE}/Side_FriedRice.png`,
  "Chow Mein": `${CDN_BASE}/Side_ChowMein.png`,
  "Super Greens": `${CDN_BASE}/Side_SuperGreens.png`,

  // Appetizers
  "Chicken Egg Roll": `${CDN_BASE}/Appetizer_ChickenEggRoll.png`,
  "Veggie Spring Roll": `${CDN_BASE}/Appetizer_VeggieSpringRoll.png`,
  "Cream Cheese Rangoon": `${CDN_BASE}/Appetizer_CreamCheeseRangoon.png`,
  "Apple Pie Roll": `${CDN_BASE}/Appetizer_ApplePieRoll.png`,

  // Drinks
  "Fountain Drink": `${CDN_BASE}/Drink_Fountain.png`,
  "Bottled Water": `${CDN_BASE}/Drink_Water.png`,
  "Dr Pepper": `${CDN_BASE}/Drink_DrPepper.png`,
  "Coca Cola": `${CDN_BASE}/Drink_CocaCola.png`,
  Sprite: `${CDN_BASE}/Drink_Sprite.png`,

  // Add more items as needed
};

export function getMenuItemImage(itemName: string): string {
  // Try exact match first
  if (menuImageMap[itemName]) {
    return menuImageMap[itemName];
  }

  // Try case-insensitive match
  const lowerName = itemName.toLowerCase();
  for (const [key, value] of Object.entries(menuImageMap)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }

  // Default fallback image
  return `${CDN_BASE}/Chicken_OrangeChicken.png`;
}
