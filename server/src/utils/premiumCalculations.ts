/**
 * Premium Entree Calculation Utilities
 * Centralized logic for calculating premium charges on combo orders
 */

export interface MenuItem {
  id: number;
  name: string;
  category: string;
  price: number;
  is_premium?: boolean;
  premium_charge?: number;
}

export interface ComboItem {
  menu_item_id: number;
  item_type: string;
  is_premium_applied?: boolean;
}

/**
 * Calculate the total premium charge for a combo based on its entree selections
 * @param comboItems - Array of items in the combo
 * @param menuItems - Map of menu item IDs to MenuItem objects
 * @returns Total premium charge to be added to base combo price
 */
export function calculatePremiumCharge(
  comboItems: ComboItem[],
  menuItems: Map<number, MenuItem>
): number {
  let premiumCharge = 0;

  for (const comboItem of comboItems) {
    // Only entrees can have premium charges
    if (comboItem.item_type !== "entree") {
      continue;
    }

    const menuItem = menuItems.get(comboItem.menu_item_id);
    if (!menuItem) {
      console.warn(`Menu item ${comboItem.menu_item_id} not found`);
      continue;
    }

    if (menuItem.is_premium) {
      // Use the menu item's specific premium charge, default to 1.50 if not set
      const charge = menuItem.premium_charge ?? 1.5;
      premiumCharge += charge;
    }
  }

  return premiumCharge;
}

/**
 * Validate that the submitted combo price matches the expected price
 * (base price + premium charges)
 * @param submittedPrice - Price submitted by the client
 * @param basePrice - Base price of the combo type
 * @param comboItems - Array of items in the combo
 * @param menuItems - Map of menu item IDs to MenuItem objects
 * @returns Object with validation result and expected price
 */
export function validateComboPrice(
  submittedPrice: number,
  basePrice: number,
  comboItems: ComboItem[],
  menuItems: Map<number, MenuItem>
): { isValid: boolean; expectedPrice: number; difference: number } {
  const premiumCharge = calculatePremiumCharge(comboItems, menuItems);
  const expectedPrice = basePrice + premiumCharge;

  // Allow for small floating point differences (1 cent)
  const difference = Math.abs(submittedPrice - expectedPrice);
  const isValid = difference < 0.01;

  return {
    isValid,
    expectedPrice: Math.round(expectedPrice * 100) / 100,
    difference: Math.round(difference * 100) / 100,
  };
}

/**
 * Mark which combo items had premium charges applied
 * @param comboItems - Array of items in the combo
 * @param menuItems - Map of menu item IDs to MenuItem objects
 * @returns Array of combo items with is_premium_applied flag set correctly
 */
export function markPremiumItems(
  comboItems: ComboItem[],
  menuItems: Map<number, MenuItem>
): ComboItem[] {
  return comboItems.map((item) => {
    const menuItem = menuItems.get(item.menu_item_id);
    const isPremiumApplied =
      item.item_type === "entree" && menuItem?.is_premium === true;

    return {
      ...item,
      is_premium_applied: isPremiumApplied,
    };
  });
}

/**
 * Get all premium menu items
 * @param menuItems - Array of all menu items
 * @returns Array of premium items only
 */
export function getPremiumItems(menuItems: MenuItem[]): MenuItem[] {
  return menuItems.filter((item) => item.is_premium === true);
}

/**
 * Get premium charge for a specific menu item
 * @param menuItem - The menu item to check
 * @returns Premium charge amount, or 0 if not premium
 */
export function getPremiumChargeForItem(menuItem: MenuItem): number {
  if (!menuItem.is_premium) {
    return 0;
  }
  return menuItem.premium_charge ?? 1.5;
}
