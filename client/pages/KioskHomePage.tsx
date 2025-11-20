import { KioskHeader } from "@/components/kiosk/KioskHeader";
import { CategoryTile } from "@/components/kiosk/CategoryTile";
import { CartButton } from "@/components/kiosk/CartButton";
import { CartItem } from "../types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCustomer } from "../contexts/CustomerContext";
import { useAccessibility } from "../contexts/AccessibilityContext";
import { getMenuItemsByCategory, FAMILY_MEAL_ITEMS } from "@/data/kioskItems";
import { API_ENDPOINTS } from "@/config";
import { useEffect, useState } from "react";

const BASE = import.meta.env.VITE_SERVER_URL ?? "http://localhost:8080";

interface KioskHomePageProps {
  cart: CartItem[];
  onSelectCategory: (category: string) => void;
  onViewCart: () => void;
  onBackToGateway: () => void;
}

const categories = [
  {
    id: "bowl",
    name: "Bowl",
    description: "1 Side & 1 Entree",
    price: "$8.30+",
    image: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4"
  },
  {
    id: "plate",
    name: "Plate",
    description: "1 Side & 2 Entrees",
    price: "$11.00+",
    image: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d"
  },
  {
    id: "bigger-plate",
    name: "Bigger Plate",
    description: "1 Side & 3 Entrees",
    price: "$13.40+",
    image: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399"
  },
  {
    id: "family-meal",
    name: "Family Meal",
    description: "2 Large Sides & 3 Large Entrees",
    price: "$38.00+",
    image: "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
  },
  {
    id: "sides",
    name: "Sides",
    description: "Fried Rice, Chow Mein & More",
    price: "$4.40+",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png"
  },
  {
    id: "appetizers",
    name: "Appetizers",
    description: "Egg Rolls & Rangoons",
    price: "$2.00+",
    image: "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
  },
  {
    id: "drinks",
    name: "Drinks",
    description: "Fountain Drinks & Water",
    price: "$2.50+",
    image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172"
  },
  {
    id: "entrees",
    name: "À La Carte Entrees",
    description: "Individual Entrees",
    price: "$9.20+",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png"
  }
];

export function KioskHomePage({ cart, onSelectCategory, onViewCart, onBackToGateway }: KioskHomePageProps) {
  const [prices, setPrices] = useState<Record<string, string>>({
    bowl: "$8.30+",
    plate: "$11.00+",
    "bigger-plate": "$13.40+",
    "family-meal": "$38.00+",
    sides: "$4.40+",
    appetizers: "$2.00+",
    drinks: "$2.50+",
    entrees: "$9.20+",
  });

  useEffect(() => {
    let mounted = true;
    const loadPrices = async () => {
      try {
        const [sides, entrees, appetizers, drinks] = await Promise.all([
          getMenuItemsByCategory("side"),
          getMenuItemsByCategory("entree"),
          getMenuItemsByCategory("appetizer"),
          getMenuItemsByCategory("drink"),
        ]);

        const comboRes = await fetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" });
        let comboTypes: any[] = [];
        if (comboRes.ok) {
          try {
            comboTypes = await comboRes.json();
          } catch (err) {
            console.error("Failed to parse combo types JSON", err);
          }
        }

        const min = (arr: any[]) => {
          if (!arr || arr.length === 0) return NaN;
          const values = arr.map((p) => parseFloat(String(p.price))).filter((n) => !isNaN(n));
          return values.length ? Math.min(...values) : NaN;
        };

        const newPrices: Record<string, string> = { ...prices };
        const sideMin = min(sides);
        if (!isNaN(sideMin)) newPrices.sides = `$${sideMin.toFixed(2)}+`;
        const entreeMin = min(entrees);
        if (!isNaN(entreeMin)) newPrices.entrees = `$${entreeMin.toFixed(2)}+`;
        const appMin = min(appetizers);
        if (!isNaN(appMin)) newPrices.appetizers = `$${appMin.toFixed(2)}+`;
        const drinkMin = min(drinks);
        if (!isNaN(drinkMin)) newPrices.drinks = `$${drinkMin.toFixed(2)}+`;

        // family meal
        if (FAMILY_MEAL_ITEMS && FAMILY_MEAL_ITEMS.length > 0) {
          const famPrice = FAMILY_MEAL_ITEMS[0].price;
          newPrices["family-meal"] = `$${parseFloat(String(famPrice)).toFixed(2)}+`;
        }

        // combos
        if (comboTypes && comboTypes.length > 0) {
          comboTypes.forEach((ct) => {
            const key = ct.name.toLowerCase().replace(/ /g, "-");
            const val = parseFloat(String(ct.base_price));
            if (!isNaN(val)) newPrices[key] = `$${val.toFixed(2)}+`;
          });
        }

        if (mounted) setPrices(newPrices);
      } catch (error) {
        console.error("Failed to load prices for kiosk home:", error);
      }
    };
    loadPrices();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const { customer } = useCustomer();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();

  return (
    <div className={`kiosk h-screen flex flex-col bg-background
      ${highContrast ? 'high-contrast' : ''}
      ${colorBlindMode ? 'color-blind' : ''}
      text-size-${textSize}`}>
      <KioskHeader
        onHome={onBackToGateway}
        showHomeButton
      />

      {customer && (
        <div className="bg-gradient-to-r from-red-50 to-red-100 border-b-2 border-red-300 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-red-700" data-i18n>Welcome, {customer.full_name.split(" ")[0]}!</h2>
            </div>
            <div className="bg-white rounded-lg px-4 py-2 shadow-md">
              <p className="text-xs text-gray-600" data-i18n>Earned Points</p>
              <p className="text-2xl font-bold text-red-700">{customer.points}</p>
            </div>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-4 pb-24">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-center mb-6 text-2xl" data-i18n>What would you like today?</h1>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {categories.map((category) => (
                <CategoryTile
                  key={category.id}
                  name={category.name}
                  description={`${category.description} • ${prices[category.id] ?? category.price}`}
                  image={category.image}
                  onClick={() => onSelectCategory(category.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>

      <CartButton
        itemCount={itemCount}
        total={total}
        onClick={onViewCart}
      />
    </div>
  );
}
