import { useState } from "react";
import { KioskHomePage } from "./KioskHomePage";
import { BuildItemSheet, ComboSelection } from "../components/kiosk/BuildItemSheet";
import { ComboSelection as CashierComboSelection } from "../components/ComboBuilder";
import { CartSheet } from "../components/kiosk/CartSheet";
import { UpsellSheet } from "../components/kiosk/UpsellSheet";
import { CheckoutSheet } from "../components/kiosk/CheckoutSheet";
import { SuccessSheet } from "../components/kiosk/SuccessSheet";
import { CartItem, Product } from "../types";
import { toast } from "sonner";

interface KioskFlowManagerProps {
  onBackToGateway: () => void;
}

type ComboType = "bowl" | "plate" | "bigger-plate" | null;

// Combo base products for cart
const comboProducts: Record<string, Product> = {
  bowl: {
    id: "combo1",
    name: "Bowl",
    description: "1 Side & 1 Entree",
    price: 8.30,
    category: "combos",
    image: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4"
  },
  plate: {
    id: "combo2",
    name: "Plate",
    description: "1 Side & 2 Entrees",
    price: 11.00,
    category: "combos",
    image: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d"
  },
  "bigger-plate": {
    id: "combo3",
    name: "Bigger Plate",
    description: "1 Side & 3 Entrees",
    price: 13.40,
    category: "combos",
    image: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399"
  }
};

export function KioskFlowManager({ onBackToGateway }: KioskFlowManagerProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Sheet states
  const [buildItemOpen, setBuildItemOpen] = useState(false);
  const [currentComboType, setCurrentComboType] = useState<ComboType>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [showUpsell, setShowUpsell] = useState(true);

  const handleSelectCategory = (category: string) => {
    if (category === "bowl" || category === "plate" || category === "bigger-plate") {
      setCurrentComboType(category);
      setBuildItemOpen(true);
    } else {
      toast.info("Category coming soon!");
    }
  };

  const handleAddComboToCart = (selections: ComboSelection) => {
    if (!currentComboType) return;
    
    const baseProduct = comboProducts[currentComboType];
    
    // Calculate price with premium charges
    const premiumCount = selections.entrees.filter(e => e.id === "5").length;
    const actualPrice = baseProduct.price + (premiumCount * 1.30);
    
    const comboWithPrice = { ...baseProduct, price: actualPrice };
    
    const newItem: CartItem = {
      product: comboWithPrice,
      quantity: selections.quantity,
      comboSelections: {
        side: selections.side || null,
        entrees: selections.entrees
      } as CashierComboSelection
    };

    setCart(prev => {
      const newCart = [...prev, newItem];
      // Show upsell only on first item (after adding)
      if (prev.length === 0 && showUpsell) {
        setTimeout(() => setUpsellOpen(true), 100);
      }
      return newCart;
    });
    toast.success("Added to cart!");
    setBuildItemOpen(false);
  };

  const handleAddBundle = () => {
    // Add bundle items to cart
    const bundleProduct: Product = {
      id: "bundle-1",
      name: "Drink & Appetizer Combo",
      description: "1 Fountain Drink, 2 Egg Rolls, 3 Rangoons",
      price: 6.99,
      category: "bundles",
      image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172"
    };
    
    setCart(prev => [...prev, { product: bundleProduct, quantity: 1 }]);
    setShowUpsell(false);
    toast.success("Bundle added!");
    setUpsellOpen(false);
  };

  const handleSkipUpsell = () => {
    setShowUpsell(false);
    setUpsellOpen(false);
  };

  const handleViewCart = () => {
    setCartOpen(true);
  };

  const handleUpdateQuantity = (index: number, quantity: number) => {
    setCart(prev => {
      const newCart = [...prev];
      newCart[index] = { ...newCart[index], quantity };
      return newCart;
    });
  };

  const handleRemoveItem = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
    toast.success("Item removed");
  };

  const handleCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const handleCompleteCheckout = (paymentMethod: string, tip: number, email?: string) => {
    // Generate order number
    const newOrderNumber = Math.floor(100 + Math.random() * 900).toString();
    
    console.log("Order completed:", {
      orderNumber: newOrderNumber,
      paymentMethod,
      tip,
      email,
      cart,
      total: cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0) + tip
    });

    setOrderNumber(newOrderNumber);
    setCheckoutOpen(false);
    setSuccessOpen(true);
  };

  const handleStartNewOrder = () => {
    setCart([]);
    setShowUpsell(true);
    setSuccessOpen(false);
  };

  return (
    <>
      <KioskHomePage
        cart={cart}
        onSelectCategory={handleSelectCategory}
        onViewCart={handleViewCart}
        onBackToGateway={onBackToGateway}
      />

      {/* Build Item Sheet */}
      {currentComboType && (
        <BuildItemSheet
          open={buildItemOpen}
          onClose={() => setBuildItemOpen(false)}
          comboType={currentComboType}
          onAddToCart={handleAddComboToCart}
        />
      )}

      {/* Cart Sheet */}
      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
      />

      {/* Upsell Sheet */}
      <UpsellSheet
        open={upsellOpen}
        onAddBundle={handleAddBundle}
        onSkip={handleSkipUpsell}
      />

      {/* Checkout Sheet */}
      <CheckoutSheet
        open={checkoutOpen}
        onClose={() => {
          setCheckoutOpen(false);
          setCartOpen(true);
        }}
        cart={cart}
        onComplete={handleCompleteCheckout}
      />

      {/* Success Sheet */}
      <SuccessSheet
        open={successOpen}
        onClose={handleStartNewOrder}
        orderNumber={orderNumber}
        estimatedTime={15}
      />
    </>
  );
}

