/**
 * @fileoverview Menu board display page for digital signage.
 * Shows menu items, combos, and seasonal promotions.
 * @module pages/MenuBoardPage
 */

import pandaLogo from "../assets/panda-logo.svg";
import bowlIcon from "../assets/bowl.png";
import plateIcon from "../assets/plate.png";
import biggerPlateIcon from "../assets/bigger_plate.png";
import { getMenuItemImage } from "../utils/menuImages";
import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";

/**
 * Seasonal/limited time menu item.
 * @interface SeasonalItem
 */
interface SeasonalItem {
  /** Item ID. */
  id: number;
  /** Display name. */
  name: string;
  /** Item category. */
  category: string;
  /** Item price. */
  price: number;
  /** Whether this is a seasonal item. */
  is_seasonal: boolean;
  /** Optional image URL. */
  image_url?: string;
}

/**
 * Regular menu item for board display.
 * @interface MenuItem
 */
interface MenuItem {
  /** Item ID. */
  id: number;
  /** Display name. */
  name: string;
  /** Item category. */
  category: string;
  /** Item price. */
  price: number;
  /** Optional image URL. */
  image_url?: string;
  /** Whether item is available. */
  availability: boolean;
}

/**
 * Menu board page for digital signage display.
 * Auto-rotates seasonal items and shows full menu.
 *
 * @returns {JSX.Element} The menu board display.
 */
export function MenuBoardPage() {
  const [seasonalItems, setSeasonalItems] = useState<SeasonalItem[]>([]);
  const [currentSeasonalIndex, setCurrentSeasonalIndex] = useState(0);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  // Fetch seasonal items on mount
  useEffect(() => {
    const fetchSeasonalItems = async () => {
      try {
        const res = await authFetch(API_ENDPOINTS.KIOSK.LIMITED_TIME, { credentials: "include" });
        if (res.ok) {
          const items = await res.json();
          console.log("Seasonal items from API:", items);
          // Convert price to number since API returns it as string
          const transformedItems = items.map((item: any) => ({
            ...item,
            price: Number(item.price),
            image_url: item.image_url // Explicitly preserve image_url
          }));
          console.log("Transformed seasonal items:", transformedItems);
          setSeasonalItems(transformedItems);
        }
      } catch (error) {
        console.error("Failed to fetch seasonal items:", error);
      }
    };
    fetchSeasonalItems();
  }, []);

  // Fetch all menu items
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const res = await authFetch(API_ENDPOINTS.MENU.ALL, { credentials: "include" });
        if (res.ok) {
          const items = await res.json();
          setMenuItems(items.filter((item: MenuItem) => item.availability !== false));
        }
      } catch (error) {
        console.error("Failed to fetch menu items:", error);
      }
    };
    fetchMenuItems();
  }, []);

  // Cycle through seasonal items every 5 seconds if there are multiple
  useEffect(() => {
    if (seasonalItems.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSeasonalIndex((prev) => (prev + 1) % seasonalItems.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [seasonalItems.length]);

  const currentSeasonalItem = seasonalItems[currentSeasonalIndex];

  // Filter menu items by category
  const entrees = menuItems.filter(item => item.category === 'entree');
  const sides = menuItems.filter(item => item.category === 'side');
  const appetizers = menuItems.filter(item => item.category === 'appetizer');
  const drinks = menuItems.filter(item => item.category === 'drink');

  // Fallback to hardcoded items if API hasn't loaded yet
  const displayEntrees = entrees.length > 0 ? entrees : [
    { id: 0, name: "Orange Chicken", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Beijing Beef", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Broccoli Beef", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Kung Pao Chicken", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Honey Sesame Chicken Breast", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Grilled Teriyaki Chicken", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Mushroom Chicken", category: "entree", price: 9.20, availability: true },
    { id: 0, name: "Honey Walnut Shrimp", category: "entree", price: 10.70, availability: true },
    { id: 0, name: "String Bean Chicken", category: "entree", price: 9.20, availability: true },
  ];

  const displaySides = sides.length > 0 ? sides : [
    { id: 0, name: "Fried Rice", category: "side", price: 4.60, availability: true },
    { id: 0, name: "Chow Mein", category: "side", price: 4.60, availability: true },
    { id: 0, name: "White Steamed Rice", category: "side", price: 4.60, availability: true },
    { id: 0, name: "Super Greens", category: "side", price: 4.60, availability: true },
  ];

  const displayAppetizers = appetizers.length > 0 ? appetizers : [
    { id: 0, name: "Chicken Egg Roll", category: "appetizer", price: 2.10, availability: true },
    { id: 0, name: "Veggie Spring Roll", category: "appetizer", price: 2.10, availability: true },
    { id: 0, name: "Cream Cheese Rangoon", category: "appetizer", price: 2.10, availability: true },
  ];

  const displayDrinks = drinks.length > 0 ? drinks : [
    { id: 0, name: "Fountain Drink", category: "drink", price: 1.99, availability: true },
    { id: 0, name: "Bottled Water", category: "drink", price: 1.50, availability: true },
  ];

  return (
    <div className="h-screen bg-white text-[#333] font-sans flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-[#D12030] p-3 shadow-md shrink-0">
        <div className="mx-auto flex justify-start items-center px-4">
          <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-xl"><img src={pandaLogo} alt="Panda Express Logo" className="w-12 h-12 rounded-full object-cover" /></div>
        </div>
      </header>      {/* Main Content */}
      <main className="flex-1 p-3 overflow-hidden">
        <div className="mx-auto grid grid-cols-1 lg:grid-cols-12 gap-1.5 h-full px-4">

          {/* Left Column (3 cols) */}
          <div className="lg:col-span-3 flex flex-col gap-3 h-full">
            {/* Pick Your Meal */}
            <div className="border-2 border-gray-200 rounded-xl p-2 shadow-sm flex-[2.5] flex flex-col min-h-0">
              <h2 className="text-[#D12030] font-bold text-base mb-1 uppercase tracking-wide border-b pb-0.5 shrink-0">Pick Your Meal</h2>
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="shrink-0">
                      <img src={bowlIcon} alt="Bowl" className="w-10 h-10 object-contain" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#D12030] text-base leading-none">BOWL</h3>
                      <p className="text-xs text-gray-600 mt-0.5">1 Entree & 1 Side</p>
                    </div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 shrink-0">$8.50</p>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="shrink-0">
                      <img src={plateIcon} alt="Plate" className="w-10 h-10 object-contain" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#D12030] text-base leading-none">PLATE</h3>
                      <p className="text-xs text-gray-600 mt-0.5">2 Entrees & 1 Side</p>
                    </div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 shrink-0">$10.10</p>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="shrink-0">
                      <img src={biggerPlateIcon} alt="Bigger Plate" className="w-10 h-10 object-contain" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#D12030] text-base leading-none">BIGGER PLATE</h3>
                      <p className="text-xs text-gray-600 mt-0.5">3 Entrees & 1 Side</p>
                    </div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 shrink-0">$11.70</p>
                </div>
                <div className="border-t pt-0.5 flex items-center justify-between gap-1.5">
                  <div>
                    <h3 className="font-bold text-[#D12030] text-base">FAMILY MEAL</h3>
                    <p className="text-xs text-gray-600">3 LG Entrees & 2 LG Sides</p>
                  </div>
                  <p className="font-bold text-sm text-gray-800 shrink-0">$44.00</p>
                </div>
              </div>
            </div>

            {/* Limited Time Only */}
            <div className="border-2 border-[#A7202D] rounded-xl overflow-hidden shadow-sm flex-[2.5] flex flex-col min-h-0">
              <div className="bg-[#A7202D] text-white text-center py-1 font-bold text-lg uppercase tracking-wider shrink-0 flex items-center justify-center gap-2">
                Limited Time Only
                {seasonalItems.length > 1 && (
                  <span className="text-sm font-normal">({currentSeasonalIndex + 1}/{seasonalItems.length})</span>
                )}
              </div>
              <div className="p-2 flex-1 flex flex-col items-center justify-center text-center bg-white min-h-0">
                {currentSeasonalItem ? (
                  <>
                    <div className="relative flex-1 w-full flex items-center justify-center min-h-0">
                      <img
                        src={currentSeasonalItem.image_url || getMenuItemImage(currentSeasonalItem.name, currentSeasonalItem.category)}
                        alt={currentSeasonalItem.name}
                        className="max-w-full max-h-full object-contain hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <h3 className="text-[#D12030] font-bold uppercase text-base max-w-[200px] mt-1 shrink-0">{currentSeasonalItem.name}</h3>
                    <p className="font-bold text-xl mt-0.5 text-gray-800 shrink-0">${Number(currentSeasonalItem.price).toFixed(2)}</p>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <p>No seasonal items available</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Middle Column (6 cols) - Entrees */}
          <div className="lg:col-span-6 border-2 border-gray-200 rounded-xl p-3 shadow-sm bg-white h-full flex flex-col overflow-hidden">
            <div className="text-center mb-2 shrink-0">
              <h2 className="text-[#D12030] font-bold text-2xl uppercase tracking-wide mb-0.5">Entrees</h2>
              <p className="text-gray-600 text-sm font-medium">$5.40 À La Carte</p>
            </div>
            <div className="grid grid-cols-3 gap-3 flex-1 min-h-0 overflow-hidden">
              {displayEntrees.slice(0, 9).map(item => (
                <div key={item.id || item.name} className="flex flex-col items-center text-center group cursor-default h-full min-h-0">
                  <div className="relative mb-0.5 flex-1 w-full flex items-center justify-center min-h-0">
                    <img
                      src={item.image_url || getMenuItemImage(item.name, item.category)}
                      alt={item.name}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="text-sm font-bold text-gray-800 leading-tight px-1 shrink-0">
                    {item.name}
                  </h3>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (3 cols) - Sides, Appetizers, Drinks */}
          <div className="lg:col-span-3 flex flex-col gap-3 h-full">
            {/* Sides */}
            <div className="border-2 border-gray-200 rounded-xl p-3 shadow-sm bg-white flex-[2] flex flex-col min-h-0">
              <div className="mb-1 shrink-0">
                <h2 className="text-[#D12030] font-bold text-xl uppercase tracking-wide">Sides</h2>
                <p className="text-gray-600 font-medium text-sm">$4.60</p>
              </div>
              <div className="grid grid-cols-2 gap-3 flex-1 min-h-0">
                {displaySides.slice(0, 4).map(item => (
                  <div key={item.id || item.name} className="flex flex-col items-center text-center group h-full min-h-0">
                    <div className="flex-1 w-full flex items-center justify-center min-h-0 mb-0.5">
                      <img
                        src={item.image_url || getMenuItemImage(item.name, item.category)}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <h3 className="text-xs font-bold text-gray-800 shrink-0">
                      {item.name}
                    </h3>
                  </div>
                ))}
              </div>
            </div>

            {/* Appetizers */}
            <div className="border-2 border-gray-200 rounded-xl p-3 shadow-sm bg-white flex-[1.8] flex flex-col min-h-0">
              <div className="mb-1 shrink-0">
                <h2 className="text-[#D12030] font-bold text-xl uppercase tracking-wide">Appetizers</h2>
                <p className="text-gray-600 font-medium text-sm">$2.10</p>
              </div>
              <div className="grid grid-cols-3 gap-3 flex-1 min-h-0">
                {displayAppetizers.slice(0, 3).map(item => (
                  <div key={item.id || item.name} className="flex flex-col items-center text-center group h-full min-h-0">
                    <div className="flex-1 w-full flex items-center justify-center min-h-0 mb-0.5">
                      <img
                        src={item.image_url || getMenuItemImage(item.name, item.category)}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <h3 className="text-xs font-bold text-gray-800 leading-tight shrink-0">
                      {item.name}
                    </h3>
                  </div>
                ))}
              </div>
            </div>

            {/* Drinks */}
            <div className="border-2 border-gray-200 rounded-xl p-3 shadow-sm bg-white flex-[1.2] flex flex-col min-h-0">
              <div className="mb-0.5 shrink-0">
                <h2 className="text-[#D12030] font-bold text-xl uppercase tracking-wide">Drinks</h2>
              </div>
              <div className="flex justify-around items-end pb-0.5 flex-1 min-h-0">
                {displayDrinks.slice(0, 2).map(item => (
                  <div key={item.id || item.name} className="flex flex-col items-center text-center group h-full min-h-0 justify-end">
                    <div className="flex-1 w-full flex items-center justify-center min-h-0 mb-0.5">
                      <img
                        src={item.image_url || getMenuItemImage(item.name, item.category)}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <h3 className="text-xs font-bold text-gray-800 shrink-0">{item.name}</h3>
                    <p className="text-[#D12030] font-bold text-xs shrink-0">${Number(item.price).toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
