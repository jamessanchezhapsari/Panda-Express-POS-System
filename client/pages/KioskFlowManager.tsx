import { useState, useEffect } from "react";
import { KioskHomePage } from "./KioskHomePage";
import { BuildItemSheet, ComboSelection } from "../components/kiosk/BuildItemSheet";
import { ComboSelection as CashierComboSelection } from "../components/ComboBuilder";
import { CartSheet } from "../components/kiosk/CartSheet";
import { UpsellSheet } from "../components/kiosk/UpsellSheet";
import { CheckoutSheet } from "../components/kiosk/CheckoutSheet";
import { SuccessSheet } from "../components/kiosk/SuccessSheet";
import { CartItem, Product } from "../types";
import { toast } from "sonner";
import { useCustomer } from "../contexts/CustomerContext";

const BASE = import.meta.env.VITE_SERVER_URL ?? "http://localhost:8080";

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
  const { customer, updatePoints, logout } = useCustomer();

  // Sheet states
  const [buildItemOpen, setBuildItemOpen] = useState(false);
  const [currentComboType, setCurrentComboType] = useState<ComboType>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [showUpsell, setShowUpsell] = useState(true);
  const [pointsEarned, setPointsEarned] = useState(0);

  // Store timeout IDs for cleanup
  const [redirectTimeoutId, setRedirectTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [statusTimeoutId, setStatusTimeoutId] = useState<NodeJS.Timeout | null>(null);

  // Log component lifecycle
  useEffect(() => {
    console.log('[KioskFlowManager] Component mounted');
    return () => {
      console.log('[KioskFlowManager] Component unmounting');
    };
  }, []);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (redirectTimeoutId) {
        console.log('[KioskFlowManager] Clearing redirect timeout on unmount');
        clearTimeout(redirectTimeoutId);
      }
      if (statusTimeoutId) {
        console.log('[KioskFlowManager] Clearing status timeout on unmount');
        clearTimeout(statusTimeoutId);
      }
    };
  }, [redirectTimeoutId, statusTimeoutId]);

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

const handleCompleteCheckout = async (paymentMethod: string, tip: number, email?: string) => {
    const fallbackOrderNumber = Math.floor(100 + Math.random() * 900).toString();

    try {
      // Calculate the total with tax (matching CheckoutSheet calculation)
      const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const tax = subtotal * 0.0825;
      const finalTotal = subtotal + tax + tip;

      const items = cart.map(item => {
        const isCombo = item.product.category === "combos";
        if (isCombo && item.comboSelections) {
          const sides = (item.comboSelections as any).sides ?? ((item.comboSelections as any).side ? [(item.comboSelections as any).side] : []);
          const comboItems = [
            ...sides.map((s: any) => ({ menu_item_id: Number(String(s.id).replace(/\D/g, "")), quantity: 1 })),
            ...(item.comboSelections as any).entrees.map((e: any) => ({ menu_item_id: Number(String(e.id).replace(/\D/g, "")), quantity: 1 }))
          ];
          const comboTypeId = Number((String(item.product.id).match(/\d+/)?.[0]) ?? 1);
          return { combo_type_id: comboTypeId, combo_items: comboItems };
        } else {
          return { combo_type_id: 5, combo_items: [{ menu_item_id: Number(String(item.product.id).replace(/\D/g, "")), quantity: item.quantity }] };
        }
      });

      console.log(`[KioskFlowManager] Checkout - Subtotal: $${subtotal.toFixed(2)}, Tax: $${tax.toFixed(2)}, Tip: $${tip.toFixed(2)}, Final Total: $${finalTotal.toFixed(2)}`);
      console.log(`[KioskFlowManager] Checkout - Cart items:`, JSON.stringify(cart, null, 2));
      console.log(`[KioskFlowManager] Checkout - Formatted items:`, JSON.stringify(items, null, 2));

      const res = await fetch(`${BASE}/api/kiosk/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items, customer_id: customer?.id, total_price: finalTotal, subtotal_for_points: subtotal })
      });

      if (!res.ok) throw new Error("order_failed");

      const data = await res.json();
      const newOrderNumber = String(data.order_id ?? fallbackOrderNumber);
      const earned = data.points_earned || Math.round(data.total_price * 100 || 0);

      setOrderNumber(newOrderNumber);
      setPointsEarned(earned);
      setCheckoutOpen(false);
      setSuccessOpen(true);

      const orderId = data.order_id;

      // Update customer points if logged in
      if (customer && earned > 0) {
        const newPoints = customer.points + earned;
        console.log(`[KioskFlowManager] Points calculation: ${customer.points} + ${earned} = ${newPoints}`);
        updatePoints(newPoints);
      }

      console.log(`[KioskFlowManager] Order success, will redirect after 5 seconds. Points earned: ${earned}`);
      const redirectTimeout = setTimeout(async () => {
        console.log('[KioskFlowManager] 5-second timeout fired, logging out and redirecting...');
        setCart([]);
        setShowUpsell(true);
        setSuccessOpen(false);

        // Logout customer and redirect to idle page
        if (customer) {
          await logout();
        }
        onBackToGateway();
      }, 5000);
      setRedirectTimeoutId(redirectTimeout);

      if (orderId) {
        const statusTimeout = setTimeout(() => {
          fetch(`${BASE}/api/order/${orderId}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ status: "Completed" })
          }).catch(err => console.error("Failed to update order status:", err));
        }, 15 * 60 * 1000);
        setStatusTimeoutId(statusTimeout);
      }
    } catch (error) {
      console.error('[KioskFlowManager] Error during checkout:', error);
      setOrderNumber(fallbackOrderNumber);
      setCheckoutOpen(false);
      setSuccessOpen(true);

      const redirectTimeout = setTimeout(async () => {
        setCart([]);
        setShowUpsell(true);
        setSuccessOpen(false);

        // Logout customer and redirect to idle page
        if (customer) {
          await logout();
        }
        onBackToGateway();
      }, 5000);
      setRedirectTimeoutId(redirectTimeout);
    }
  };

  const handleStartNewOrder = () => {
    // Clear any pending timeouts
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      setRedirectTimeoutId(null);
    }
    if (statusTimeoutId) {
      clearTimeout(statusTimeoutId);
      setStatusTimeoutId(null);
    }

    setCart([]);
    setShowUpsell(true);
    setSuccessOpen(false);

    // Logout customer after order completion (simulating real kiosk)
    if (customer) {
      logout();
    }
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
        customerName={customer?.full_name.split(" ")[0]}
        pointsEarned={pointsEarned}
      />
    </>
  );
}
