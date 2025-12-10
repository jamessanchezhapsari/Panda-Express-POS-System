/**
 * @fileoverview Premium entree calculation utilities for the client.
 * Provides functions to calculate premium charges on combo orders.
 * @module utils/premiumCalculations
 */

/**
 * Product interface for menu items.
 * @interface Product
 */
export interface Product {
  /** Unique product identifier */
  id: string;
  name: string;
  category: string;
  price: number;
  is_premium?: boolean;
  premium_charge?: number;
}

/**
 * Check if a menu item is premium
 * @param item - The menu item to check
 * @returns True if the item is premium
 */
export function isPremiumItem(item: Product): boolean {
  return item.is_premium === true;
}

/**
 * Get the premium charge for a specific item
 * @param item - The menu item
 * @returns Premium charge amount, or 0 if not premium
 */
export function getPremiumCharge(item: Product): number {
  if (!item.is_premium) {
    return 0;
  }
  return item.premium_charge ?? 1.5;
}

/**
 * Calculate total premium charges for a list of entrees
 * @param entrees - Array of selected entree products
 * @returns Total premium charge
 */
export function calculatePremiumCharges(entrees: Product[]): number {
  return entrees.reduce((total, entree) => {
    return total + getPremiumCharge(entree);
  }, 0);
}

/**
 * Calculate the final price of a combo including premium charges
 * @param basePrice - Base price of the combo
 * @param entrees - Array of selected entree products
 * @returns Final combo price with premium charges included
 */
export function calculateComboPrice(
  basePrice: number,
  entrees: Product[]
): number {
  // Validate inputs to prevent NaN propagation
  if (typeof basePrice !== "number" || isNaN(basePrice)) {
    console.error("Invalid base price in calculateComboPrice:", basePrice);
    return 0;
  }

  const premiumCharges = calculatePremiumCharges(entrees);

  if (isNaN(premiumCharges)) {
    console.error("Invalid premium charges calculated:", premiumCharges);
    return basePrice; // Return base price without premium if calculation fails
  }

  return basePrice + premiumCharges;
}

/**
 * Count how many premium items are in a selection
 * @param items - Array of products
 * @returns Number of premium items
 */
export function countPremiumItems(items: Product[]): number {
  return items.filter((item) => item.is_premium === true).length;
}

/**
 * Get all premium items from a list
 * @param items - Array of products
 * @returns Array containing only premium items
 */
export function filterPremiumItems(items: Product[]): Product[] {
  return items.filter((item) => item.is_premium === true);
}

/**
 * Format premium charge for display
 * @param charge - Premium charge amount
 * @returns Formatted string (e.g., "+$1.50")
 */
export function formatPremiumCharge(charge: number): string {
  return `+$${charge.toFixed(2)}`;
}

/**
 * Get premium items with their charges
 * @param items - Array of products
 * @returns Array of objects with item and charge
 */
export function getPremiumItemsWithCharges(
  items: Product[]
): Array<{ item: Product; charge: number }> {
  return items
    .filter((item) => item.is_premium)
    .map((item) => ({
      item,
      charge: getPremiumCharge(item),
    }));
}
