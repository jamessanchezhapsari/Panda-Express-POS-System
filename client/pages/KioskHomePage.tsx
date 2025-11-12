import { KioskHeader } from "../components/kiosk/KioskHeader";
import { CategoryTile } from "../components/kiosk/CategoryTile";
import { CartButton } from "../components/kiosk/CartButton";
import { CartItem } from "../types";
import { ScrollArea } from "../components/ui/scroll-area";
import { useState } from "react";
import { useCustomer } from "../contexts/CustomerContext";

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
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const { customer } = useCustomer();

  return (
    <div className="h-screen flex flex-col bg-white relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-red-50 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-red-50 rounded-full blur-[100px]" />
      </div>

      <KioskHeader onHome={onBackToGateway} showHomeButton />

      {customer && (
        <div className="relative bg-gradient-to-r from-red-50 to-red-100 border-b-2 border-red-200 px-6 py-3 shadow-sm">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#C8102E]">Welcome, {customer.full_name.split(" ")[0]}! 👋</h2>
            </div>
            <div className="bg-white rounded-lg px-6 py-2 shadow-md border-2 border-[#C8102E]/20">
              <p className="text-xs text-gray-600 font-medium">Earned Points</p>
              <p className="text-2xl font-bold text-[#C8102E]">{customer.points}</p>
            </div>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 relative">
        <div className="p-6 pb-32">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-center mb-8 text-3xl md:text-4xl font-bold text-gray-900">What would you like today?</h1>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {categories.map((category) => (
                <CategoryTile
                  key={category.id}
                  name={category.name}
                  description={`${category.description} • ${category.price}`}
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
