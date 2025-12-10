/**
 * @fileoverview Menu board sheet for displaying full menu.
 * Shows all menu items organized by category with prices.
 * @module components/MenuBoardSheet
 */

import { useEffect, useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X } from "lucide-react";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { getMenuItemImage } from "@/utils/menuImages";
import pandaLogo from "../assets/panda-logo.svg";
import gingerBreadImage from "../assets/gingerbread-cream-cheese-rangoon.jpg";

/**
 * Props for the MenuBoardSheet component.
 * @interface MenuBoardSheetProps
 */
interface MenuBoardSheetProps {
  /** Whether the sheet is open. */
  open: boolean;
  /** Handler to close the sheet. */
  onClose: () => void;
}

/**
 * Menu item data structure.
 * @interface MenuItem
 */
interface MenuItem {
  /** Unique item identifier. */
  id: string;
  /** Display name. */
  name: string;
  /** Item price. */
  price: number;
  /** Item category. */
  category: string;
  /** Image URL. */
  image: string;
  /** Optional description. */
  description?: string;
}

/** Image URLs for combo types. */
const comboImageMap: Record<string, string> = {
  bowl: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
  plate: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
  "bigger-plate": "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  "bigger plate": "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  "family-meal": "https://olo-images-live.imgix.net/9e/9edbbda5f34b4658a72a72e47cbc5137.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=39bd15bddc7d4d03087e50b409c042ce",
};

// Fallback combo data
const FALLBACK_COMBOS: MenuItem[] = [
  {
    id: "combo-1",
    name: "Bowl",
    price: 8.50,
    category: "combo",
    image: comboImageMap["bowl"],
    description: "1 Side & 1 Entree",
  },
  {
    id: "combo-2",
    name: "Plate",
    price: 10.10,
    category: "combo",
    image: comboImageMap["plate"],
    description: "1 Side & 2 Entrees",
  },
  {
    id: "combo-3",
    name: "Bigger Plate",
    price: 11.70,
    category: "combo",
    image: comboImageMap["bigger-plate"],
    description: "1 Side & 3 Entrees",
  },
];

// Fallback menu items data
const FALLBACK_ENTREES: MenuItem[] = [
  { id: "1", name: "Orange Chicken", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png", description: "Our signature sweet and spicy chicken" },
  { id: "2", name: "Beijing Beef", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BeijingBeef.png", description: "Crispy beef with bell peppers and onions" },
  { id: "3", name: "Kung Pao Chicken", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_KungPaoChicken.png", description: "Spicy chicken with peanuts and vegetables" },
  { id: "4", name: "Broccoli Beef", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BroccoliBeef.png", description: "Tender beef and fresh broccoli in ginger soy sauce" },
  { id: "5", name: "Honey Walnut Shrimp", price: 11.00, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Seafood_HoneyWalnutShrimp.png", description: "Tempura shrimp in honey sauce with candied walnuts" },
  { id: "6", name: "Grilled Teriyaki Chicken", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_GrilledTeriyakiChicken.png", description: "Grilled chicken thigh with teriyaki sauce" },
  { id: "7", name: "Mushroom Chicken", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_MushroomChicken.png", description: "Light and savory with zucchini and mushrooms" },
  { id: "13", name: "Black Pepper Chicken", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_BlackPepperChicken.png", description: "Marinated chicken with celery and onions in black pepper sauce" },
  { id: "14", name: "String Bean Chicken Breast", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/ChickenBreast_StringBeanChickenBreast.png", description: "Chicken breast with string beans in mild ginger soy sauce" },
  { id: "15", name: "Honey Sesame Chicken Breast", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/ChickenBreast_HoneySesameChickenBreast.png", description: "Crispy chicken breast with a sweet honey glaze" },
];

const FALLBACK_SIDES: MenuItem[] = [
  { id: "8", name: "Fried Rice", price: 4.40, category: "side", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png", description: "Steamed rice wok-tossed with eggs, peas, carrots and green onions" },
  { id: "9", name: "Chow Mein", price: 4.40, category: "side", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_ChowMein.png", description: "Stir-fried wheat noodles with onions, celery and cabbage" },
  { id: "10", name: "Super Greens", price: 4.40, category: "side", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Vegetables_SuperGreens.png", description: "Broccoli, kale and cabbage tossed with garlic broth" },
  { id: "11", name: "White Steamed Rice", price: 4.40, category: "side", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_WhiteSteamedRice.png", description: "Steamed white rice, light and fluffy" },
];

const FALLBACK_APPETIZERS: MenuItem[] = [
  { id: "app-1", name: "Chicken Egg Roll", price: 2.00, category: "appetizer", image: "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160", description: "Crispy roll filled with chicken and veggies" },
  { id: "app-2", name: "Veggie Spring Roll", price: 2.00, category: "appetizer", image: "https://olo-images-live.imgix.net/18/183834b8a35a4737a73a28421f68b4f0.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=0d4be7c417ec1998251da41d5bfe13fb", description: "Savory cabbage, carrots and mushrooms in a crispy wrap" },
  { id: "app-3", name: "Cream Cheese Rangoon", price: 2.00, category: "appetizer", image: "https://olo-images-live.imgix.net/fe/fef7db209d7d41e6ae065af16afa1577.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=f14d518edf4e7ee0fd22b4d3cddc59b8", description: "Crispy rangoons filled with cream cheese" },
];

const FALLBACK_DRINKS: MenuItem[] = [
  { id: "drink-1", name: "Fountain Drink (Sm)", price: 2.50, category: "drink", image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172", description: "Small Coca-Cola Freestyle beverage" },
  { id: "drink-2", name: "Fountain Drink (Med)", price: 2.90, category: "drink", image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172", description: "Medium Coca-Cola Freestyle beverage" },
  { id: "drink-3", name: "Fountain Drink (Lg)", price: 3.30, category: "drink", image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172", description: "Large Coca-Cola Freestyle beverage" },
  { id: "drink-4", name: "Bottled Water", price: 2.20, category: "drink", image: "https://olo-images-live.imgix.net/02/02c37c0783f44e95bb99e3df9d8a33dc.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=b45bf71487256a41c2b36b012a33cd4a", description: "Purified 16.9oz bottled water" },
];

export function MenuBoardSheet({ open, onClose }: MenuBoardSheetProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [combos, setCombos] = useState<MenuItem[]>(FALLBACK_COMBOS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [menuRes, comboRes] = await Promise.all([
          authFetch(API_ENDPOINTS.MENU.ALL, { credentials: "include" }).catch(() => null),
          authFetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" }).catch(() => null),
        ]);

        // Process menu items
        if (menuRes?.ok) {
          const items = await menuRes.json().catch(() => []);
          if (items.length > 0) {
            const transformed: MenuItem[] = items
              .filter((item: any) => item.availability !== false)
              .map((item: any) => ({
                id: String(item.id),
                name: item.name,
                price: Number(item.price),
                category: String(item.category || "").toLowerCase(),
                image: item.image_url || getMenuItemImage(item.name, item.category),
                is_premium: item.is_premium,
                premium_charge: item.premium_charge,
              }));
            setMenuItems(transformed);
          } else {
            // Use fallback if API returns empty
            setMenuItems([...FALLBACK_ENTREES, ...FALLBACK_SIDES, ...FALLBACK_APPETIZERS, ...FALLBACK_DRINKS]);
          }
        } else {
          // Use fallback if API fails
          setMenuItems([...FALLBACK_ENTREES, ...FALLBACK_SIDES, ...FALLBACK_APPETIZERS, ...FALLBACK_DRINKS]);
        }

        // Process combo types
        if (comboRes?.ok) {
          const comboTypes = await comboRes.json().catch(() => []);
          if (comboTypes.length > 0) {
            const comboItems: MenuItem[] = comboTypes
              .filter((ct: any) => ct.id !== 5) // Exclude A La Carte
              .map((ct: any) => {
                const key = String(ct.name || "").toLowerCase().replace(/ /g, "-");
                return {
                  id: `combo-${ct.id}`,
                  name: ct.name,
                  price: Number(ct.base_price),
                  category: "combo",
                  image: comboImageMap[key] || comboImageMap[ct.name?.toLowerCase()] || comboImageMap["bowl"],
                  description: `${ct.num_sides || 0} Side & ${ct.num_entrees || 0} Entree${ct.num_entrees > 1 ? "s" : ""}`,
                };
              });
            setCombos(comboItems.length > 0 ? comboItems : FALLBACK_COMBOS);
          }
        }
      } catch (error) {
        console.error("Failed to fetch menu data:", error);
        // Use fallback data
        setMenuItems([...FALLBACK_ENTREES, ...FALLBACK_SIDES, ...FALLBACK_APPETIZERS, ...FALLBACK_DRINKS]);
        setCombos(FALLBACK_COMBOS);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [open]);

  const entrees = menuItems.filter((item) => item.category === "entree");
  const sides = menuItems.filter((item) => item.category === "side");
  const appetizers = menuItems.filter((item) => item.category === "appetizer");
  const drinks = menuItems.filter((item) => item.category === "drink");
  const seasonalItems = menuItems.filter((item: any) => item.is_seasonal);

  // Use fallbacks if categories are empty
  const displayEntrees = entrees.length > 0 ? entrees : FALLBACK_ENTREES;
  const displaySides = sides.length > 0 ? sides : FALLBACK_SIDES;
  const displayAppetizers = appetizers.length > 0 ? appetizers : FALLBACK_APPETIZERS;
  const displayDrinks = drinks.length > 0 ? drinks : FALLBACK_DRINKS;

  // Get featured combo for promotion panel
  const featuredCombo = combos.find(c => c.name.toLowerCase().includes("plate") && !c.name.toLowerCase().includes("bigger")) || combos[1] || combos[0];

  // Meal types (non-family combos)
  const mealTypes = combos.filter(c => !c.name.toLowerCase().includes("family"));

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        side="bottom"
        className="h-screen max-w-full p-0 border-none overflow-hidden w-full"
      >
        {loading ? (
          <div className="h-full flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#C8102E]"></div>
              <p className="mt-4 text-gray-600">Loading menu...</p>
            </div>
          </div>
        ) : (
          <div className="h-full flex bg-gray-50">
            {/* Left Panel - Meal Types (22% width) */}
            <div className="w-[22%] border-r-4 border-gray-200 bg-white text-[#C8102E] flex flex-col relative">
              {/* Close button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="absolute top-2 right-2 text-[#C8102E] hover:bg-gray-100 h-10 w-10 z-50"
              >
                <X className="h-6 w-6" />
              </Button>

              {/* Panda Logo */}
              <div className="border-b-2 border-gray-200 p-6 flex items-center justify-center">
                <img src={pandaLogo} alt="Panda Express" className="h-16 w-auto" />
              </div>

              <ScrollArea className="flex-1">
                <div className="p-6 space-y-4">
                  {/* Header */}
                  <div className="mb-6">
                    <h2 className="text-xl font-bold tracking-wide">PICK YOUR MEAL</h2>
                  </div>

                  {/* Meal options */}
                  <div className="space-y-3">
                    {mealTypes.map((meal) => {
                      const Icon = () => (
                        <svg width="50" height="50" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="10" y="25" width="10" height="25" stroke="currentColor" strokeWidth="2.5" fill="none" />
                          <rect x="24" y="15" width="10" height="35" stroke="currentColor" strokeWidth="2.5" fill="none" />
                          {meal.name.toLowerCase().includes("bigger") && <rect x="38" y="20" width="10" height="30" stroke="currentColor" strokeWidth="2.5" fill="none" />}
                        </svg>
                      );

                      return (
                        <div
                          key={meal.id}
                          className="w-full bg-white rounded-lg p-4 text-left border-2 border-gray-200"
                        >
                          <div className="flex items-start gap-4">
                            <div className="text-[#C8102E] flex-shrink-0">
                              <Icon />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-bold mb-1">{meal.name.toUpperCase()}</h3>
                              <p className="text-sm text-gray-600">{meal.description}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Family Meal Section */}
                  <div className="mt-8 pt-6 border-t-2 border-gray-200">
                    <h3 className="text-lg font-bold mb-2">FAMILY MEAL</h3>
                    <p className="text-sm text-gray-600">3 LG Entrees & 2 Sides</p>
                  </div>
                </div>
              </ScrollArea>

              {/* Limited Time Only Section - Outside scroll area, at bottom */}
              {seasonalItems.length > 0 && (
                <div className="p-4 border-t-4 border-gray-200">
                  <div className="bg-white rounded-lg overflow-hidden border-2 border-[#C8102E]">
                    <div className="bg-[#C8102E] text-white text-center py-2 font-bold text-xs tracking-wider">
                      LIMITED TIME ONLY
                    </div>
                    <div className="p-3 bg-white">
                      <div className="flex flex-col items-center">
                        <img
                          src={gingerBreadImage}
                          alt="Gingerbread Cream Cheese Rangoons"
                          className="w-24 h-24 object-contain mb-2"
                        />
                        <h4 className="font-bold text-xs text-center leading-tight mb-1 text-[#C8102E]">
                          GINGERBREAD CREAM CHEESE<br />RANGOONS
                        </h4>
                        <p className="text-base font-bold text-[#C8102E]">
                          ${seasonalItems[0]?.price?.toFixed(2) || "2.95"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Center Panel - Entrees (48% width) */}
            <div className="w-[48%] border-r-4 border-gray-200 flex flex-col bg-white">
              {/* Header */}
              <div className="px-6 py-4 border-b-2 border-gray-200 flex-shrink-0">
                <h2 className="text-2xl font-bold text-[#C8102E] tracking-wide">ENTREES</h2>
                <p className="text-lg text-gray-600 mt-1">$5.40 À La Carte</p>
              </div>

              {/* Items Grid */}
              <ScrollArea className="flex-1">
                <div className="grid grid-cols-2 gap-4 p-6">
                  {displayEntrees.map((item: any) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden flex flex-col"
                    >
                      {/* Image Container */}
                      <div className="relative w-full aspect-square bg-white p-4 flex items-center justify-center">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = getMenuItemImage(item.name, item.category);
                          }}
                        />
                        {/* Premium Badge */}
                        {item.is_premium && item.premium_charge && (
                          <Badge
                            variant="destructive"
                            className="absolute top-2 right-2 bg-[#C8102E] text-white font-bold text-xs px-2 py-1"
                          >
                            +${item.premium_charge.toFixed(2)}
                          </Badge>
                        )}
                      </div>

                      {/* Item Info */}
                      <div className="p-3 text-center border-t border-gray-200">
                        <h3 className="font-semibold text-sm leading-tight min-h-[2.5rem] flex items-center justify-center">
                          {item.name}
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Right Panel - Sides, Appetizers, Drinks (30% width) */}
            <div className="w-[30%] flex flex-col bg-white">
              {/* Sides Section */}
              <div className="flex-1 border-b-4 border-gray-200 flex flex-col">
                <div className="px-4 py-3 border-b-2 border-gray-200 flex-shrink-0">
                  <h2 className="text-xl font-bold text-[#C8102E] tracking-wide">SIDES</h2>
                  <p className="text-base text-gray-600">$4.60</p>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-3">
                    {displaySides.map((item) => (
                      <div
                        key={item.id}
                        className="w-full bg-white rounded-lg border-2 border-gray-200 overflow-hidden p-3 flex items-center gap-3"
                      >
                        <div className="w-20 h-20 flex-shrink-0 bg-white rounded-md flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getMenuItemImage(item.name, item.category);
                            }}
                          />
                        </div>
                        <div className="flex-1 text-left">
                          <h3 className="font-semibold text-sm leading-tight">{item.name}</h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Appetizers Section */}
              <div className="flex-1 border-b-4 border-gray-200 flex flex-col">
                <div className="px-4 py-3 border-b-2 border-gray-200 flex-shrink-0">
                  <h2 className="text-xl font-bold text-[#C8102E] tracking-wide">APPETIZERS</h2>
                  <p className="text-base text-gray-600">$2.10</p>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-3">
                    {displayAppetizers.map((item) => (
                      <div
                        key={item.id}
                        className="w-full bg-white rounded-lg border-2 border-gray-200 overflow-hidden p-3 flex items-center gap-3"
                      >
                        <div className="w-20 h-20 flex-shrink-0 bg-white rounded-md flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getMenuItemImage(item.name, item.category);
                            }}
                          />
                        </div>
                        <div className="flex-1 text-left">
                          <h3 className="font-semibold text-sm leading-tight">{item.name}</h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Drinks Section */}
              <div className="flex-1 flex flex-col">
                <div className="px-4 py-3 border-b-2 border-gray-200 flex-shrink-0">
                  <h2 className="text-xl font-bold text-[#C8102E] tracking-wide">DRINKS</h2>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-3">
                    {displayDrinks.map((item) => (
                      <div
                        key={item.id}
                        className="w-full bg-white rounded-lg border-2 border-gray-200 overflow-hidden p-3 flex items-center gap-3"
                      >
                        <div className="w-20 h-20 flex-shrink-0 bg-white rounded-md flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getMenuItemImage(item.name, item.category);
                            }}
                          />
                        </div>
                        <div className="flex-1 text-left">
                          <h3 className="font-semibold text-sm leading-tight">{item.name}</h3>
                          <p className="text-sm text-gray-600 mt-1">${item.price.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
