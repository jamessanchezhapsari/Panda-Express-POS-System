import { useEffect, useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { API_ENDPOINTS } from "@/config";
import { getMenuItemImage } from "@/utils/menuImages";
import pandaLogo from "../assets/panda-logo.svg";

interface MenuBoardSheetProps {
  open: boolean;
  onClose: () => void;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description?: string;
}

// Combo images mapping
const comboImageMap: Record<string, string> = {
  bowl: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
  plate: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
  "bigger-plate": "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  "bigger plate": "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  "family-meal": "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160",
};

// Fallback combo data
const FALLBACK_COMBOS: MenuItem[] = [
  {
    id: "combo-1",
    name: "Bowl",
    price: 8.30,
    category: "combo",
    image: comboImageMap["bowl"],
    description: "1 Side & 1 Entree",
  },
  {
    id: "combo-2",
    name: "Plate",
    price: 11.00,
    category: "combo",
    image: comboImageMap["plate"],
    description: "1 Side & 2 Entrees",
  },
  {
    id: "combo-3",
    name: "Bigger Plate",
    price: 13.40,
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
  { id: "14", name: "String Bean Chicken Breast", price: 9.20, category: "entree", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_StringBeanChickenBreast.png", description: "Chicken breast with string beans in mild ginger soy sauce" },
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

function MenuItemCard({ item, size = "normal" }: { item: MenuItem; size?: "normal" | "large" }) {
  const isLarge = size === "large";
  
  return (
    <div className="flex flex-col items-center">
      <div className={`${isLarge ? "w-32 h-32" : "w-24 h-24"} mb-2`}>
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-contain drop-shadow-lg"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getMenuItemImage(item.name);
          }}
        />
      </div>
      <h3 className="text-white font-bold text-center text-sm leading-tight mb-1 max-w-[120px]">
        {item.name}
      </h3>
      <div className="flex items-center gap-2">
        <span className="text-amber-400 font-semibold text-xs">Price</span>
        <span className="text-white font-bold text-base">
          ${item.price.toFixed(2)}
        </span>
      </div>
    </div>
  );
}

function CategoryHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-1 h-5 bg-[#C8102E] rounded-full" />
      <h2 className="text-lg font-bold text-white uppercase tracking-wide">{title}</h2>
      <div className="flex-1 h-px bg-gray-600 ml-2" />
    </div>
  );
}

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
          fetch(API_ENDPOINTS.MENU.ALL, { credentials: "include" }).catch(() => null),
          fetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" }).catch(() => null),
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
                image: item.image || getMenuItemImage(item.name),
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

  // Use fallbacks if categories are empty
  const displayEntrees = entrees.length > 0 ? entrees : FALLBACK_ENTREES;
  const displaySides = sides.length > 0 ? sides : FALLBACK_SIDES;
  const displayAppetizers = appetizers.length > 0 ? appetizers : FALLBACK_APPETIZERS;
  const displayDrinks = drinks.length > 0 ? drinks : FALLBACK_DRINKS;

  // Get featured combo for promotion panel
  const featuredCombo = combos.find(c => c.name.toLowerCase().includes("plate") && !c.name.toLowerCase().includes("bigger")) || combos[1] || combos[0];

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        side="bottom"
        className="h-screen p-0 border-none"
      >
        <div className="h-full flex bg-[#1a1a2e]">
          {/* Left Promotional Panel */}
          <div className="w-72 flex-shrink-0 bg-[#C8102E] flex flex-col relative overflow-hidden">
            {/* Decorative background pattern */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-52 right-0 w-20 h-20 border-4 border-white rounded-full" />
              <div className="absolute bottom-32 left-0 w-16 h-16 border-4 border-white rounded-full" />
            </div>
            
            {/* Logo in circle */}
            <div className="p-4 relative z-10">
              <div className="w-36 h-36 bg-white rounded-full mx-auto flex items-center justify-center shadow-lg">
                <img src={pandaLogo} alt="Panda Express" className="w-28 h-28 object-contain" />
              </div>
            </div>

            {/* Featured Item */}
            <div className="flex-1 flex flex-col items-center justify-center px-4 relative z-10">
              <img
                src={featuredCombo?.image || comboImageMap["plate"]}
                alt="Featured Combo"
                className="w-52 h-auto drop-shadow-2xl mb-2"
              />
              <h2 className="text-3xl font-black text-white text-center tracking-tight" style={{ fontFamily: "'Impact', sans-serif" }}>
                {featuredCombo?.name?.toUpperCase() || "PLATE"}
              </h2>
              <h3 className="text-2xl font-black text-white text-center" style={{ fontFamily: "'Impact', sans-serif" }}>
                COMBO
              </h3>
              <p className="text-5xl font-black text-amber-300 mt-1" style={{ fontFamily: "'Impact', sans-serif" }}>
                ${featuredCombo?.price?.toFixed(2) || "11.00"}
              </p>
              <p className="text-white/80 text-sm mt-1 text-center">
                {featuredCombo?.description || "1 Side & 2 Entrees"}
              </p>
            </div>

            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="absolute top-3 right-3 text-white hover:bg-red-700 h-9 w-9 z-20"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Right Menu Grid */}
          <div className="flex-1 overflow-auto p-4">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-white text-xl">Loading menu...</div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Combos Row */}
                <div>
                  <CategoryHeader title="Combos" />
                  <div className="grid grid-cols-3 gap-4">
                    {combos.map((item) => (
                      <MenuItemCard key={item.id} item={item} size="large" />
                    ))}
                  </div>
                </div>

                {/* Entrees Row */}
                <div>
                  <CategoryHeader title="Entrees" />
                  <div className="grid grid-cols-5 gap-3">
                    {displayEntrees.slice(0, 5).map((item) => (
                      <MenuItemCard key={item.id} item={item} />
                    ))}
                  </div>
                  {displayEntrees.length > 5 && (
                    <div className="grid grid-cols-5 gap-3 mt-3">
                      {displayEntrees.slice(5, 10).map((item) => (
                        <MenuItemCard key={item.id} item={item} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Sides & Appetizers Row */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <CategoryHeader title="Sides" />
                    <div className="grid grid-cols-2 gap-3">
                      {displaySides.map((item) => (
                        <MenuItemCard key={item.id} item={item} />
                      ))}
                    </div>
                  </div>

                  <div>
                    <CategoryHeader title="Appetizers" />
                    <div className="grid grid-cols-2 gap-3">
                      {displayAppetizers.map((item) => (
                        <MenuItemCard key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Drinks Row */}
                <div>
                  <CategoryHeader title="Drinks" />
                  <div className="grid grid-cols-4 gap-3">
                    {displayDrinks.map((item) => (
                      <MenuItemCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
