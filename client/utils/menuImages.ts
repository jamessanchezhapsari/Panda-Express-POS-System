// Menu item image mappings
// Maps menu item names to their image URLs

export const menuImageMap: { [key: string]: string } = {
  // Entrees
  "Orange Chicken": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png",
  "Beijing Beef": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BeijingBeef.png",
  "Kung Pao Chicken": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_KungPaoChicken.png",
  "Mushroom Chicken": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_MushroomChicken.png",
  "Broccoli Beef": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BroccoliBeef.png",
  "SweetFire Chicken Breast": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_SweetFireChickenBreast.png",
  "Grilled Teriyaki Chicken": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_GrilledTeriyakiChicken.png",
  "Honey Walnut Shrimp": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Seafood_HoneyWalnutShrimp.png",
  "Black Pepper Chicken": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_BlackPepperChicken.png",
  "String Bean Chicken Breast": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_StringBeanChickenBreast.png",
  
  // Sides
  "White Steamed Rice": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Side_WhiteRice.png",
  "Fried Rice": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Side_FriedRice.png",
  "Chow Mein": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Side_ChowMein.png",
  "Super Greens": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Side_SuperGreens.png",
  
  // Appetizers
  "Chicken Egg Roll": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Appetizer_ChickenEggRoll.png",
  "Veggie Spring Roll": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Appetizer_VeggieSpringRoll.png",
  "Cream Cheese Rangoon": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Appetizer_CreamCheeseRangoon.png",
  "Apple Pie Roll": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Appetizer_ApplePieRoll.png",
  
  // Drinks
  "Fountain Drink": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_Fountain.png",
  "Bottled Water": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_Water.png",
  "Dr Pepper": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_DrPepper.png",
  "Coca Cola": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_CocaCola.png",
  "Sprite": "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Drink_Sprite.png",
  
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
  return "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png";
}
