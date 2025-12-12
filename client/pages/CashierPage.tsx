/**
 * @fileoverview Cashier point-of-sale page component.
 * Provides a full-featured POS interface for creating and managing orders.
 * Includes combo building, cart management, checkout, and order history.
 * @module pages/CashierPage
 */

import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { POSMenuButton } from "@/components/POSMenuButton";
import { CurrentOrder } from "@/components/CurrentOrder";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckoutForm } from "@/components/CheckoutForm";
import { ComboBuilder } from "@/components/ComboBuilder";
import { OrderConfirmationDialog } from "@/components/OrderConfirmationDialog";
import { OrdersTab } from "@/components/manager/OrdersTab";
import { Badge } from "@/components/ui/badge";
import { LogOut, History } from "lucide-react";
import { CartItem, Product, User, Order, OrderDetails, ComboSelection } from "../types";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { getMenuItemImage } from "../utils/menuImages";
import pandaLogo from "../assets/panda-logo.svg";
import { Order as ManagerOrder } from "@/components/manager/types";
import { calculateComboPrice, countPremiumItems, getPremiumCharge } from "@/utils/premiumCalculations";

const PREMIUM_CHARGE = 1.30;

type UnfinishedOrder = {
  id: number;
  order_timestamp: string;
  customer_name?: string;
  combos?: {
    combo_id: number;
    combo_type_id: number;
    combo_name: string;
    items: { name: string; type: string; quantity: number }[];
  }[];
  items?: { name: string; type: string; quantity: number }[];
};

// Helper function to determine if an entree is premium based on price
const isPremiumEntree = (entree: Product, allEntrees: Product[]): boolean => {
  if (allEntrees.length === 0) return false;

  // Calculate the average price of all entrees
  const totalPrice = allEntrees.reduce((sum, e) => sum + e.price, 0);
  const averagePrice = totalPrice / allEntrees.length;

  // An entree is premium if its price is significantly above average
  // Using a threshold of 15% above average price
  const premiumThreshold = averagePrice * 1.15;

  return entree.price > premiumThreshold;
};

/**
 * Props for the CashierPage component.
 * @interface CashierPageProps
 */
interface CashierPageProps {
  /** Authenticated cashier using the POS. */
  user: User;
  /** Callback to log the cashier out of the session. */
  onLogout: () => void;
  /** Opens the manager dashboard for users with access. */
  onOpenManager: () => void;
  /** Notifies parent components when an order finishes processing. */
  onOrderComplete: (order: Order) => void;
}

/**
 * Cashier point-of-sale page component.
 * Provides a complete POS interface with:
 * - Menu browsing by category
 * - Combo meal builder
 * - Shopping cart with item management
 * - Checkout with multiple payment methods
 * - Order history and in-progress order viewing
 * - Order editing for in-progress orders
 *
 * @param {CashierPageProps} props - Component props.
 * @returns {JSX.Element} The cashier POS interface.
 */
export function CashierPage({ user, onLogout, onOpenManager, onOrderComplete }: CashierPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [comboBuilderOpen, setComboBuilderOpen] = useState(false);
  const [selectedCombo, setSelectedCombo] = useState<Product | null>(null);
  const [editingComboIndex, setEditingComboIndex] = useState<number | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingOrder, setProcessingOrder] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<{ orderId: string; orderNumber: string; orderType?: "dine-in" | "to-go" } | null>(null);

  // Order history state
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [recentOrders, setRecentOrders] = useState<ManagerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Helper function to get combo images
  const getComboImage = (comboId: number): string => {
    const images: { [key: number]: string } = {
      1: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
      2: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
      3: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
      4: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
    };
    return images[comboId] || images[1];
  };

    // Fetch menu items from API
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        setLoading(true);

        // Fetch both menu items and combo types in parallel
        const [menuResponse, comboResponse] = await Promise.all([
          fetch(API_ENDPOINTS.MENU.ALL, { credentials: "include" }),
          fetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" }),
        ]);

        if (!menuResponse.ok) {
          throw new Error("Failed to fetch menu items");
        }

        const menuItems = await menuResponse.json();
        console.log("Raw API response:", menuItems);
        console.log("Number of items:", menuItems.length);

        // Fetch combo types (if available)
        let comboProducts: Product[] = [];
        if (comboResponse.ok) {
          const comboTypes = await comboResponse.json();
          console.log("Combo types:", comboTypes);

          // Transform combo types to Product format, excluding A La Carte (id: 5)
          comboProducts = comboTypes
            .filter((combo: any) => {
              console.log(`Checking combo: id=${combo.id}, name=${combo.name}`);
              return combo.id !== 5 && combo.id !== "5"; // Exclude A La Carte (check both number and string)
            })
            .map((combo: any) => ({
              id: `combo${combo.id}`,
              name: combo.name,
              description: `${combo.num_sides} Side${combo.num_sides > 1 ? 's' : ''} & ${combo.num_entrees} Entree${combo.num_entrees > 1 ? 's' : ''}`,
              price: Number(combo.base_price),
              category: "combos",
              image: getComboImage(combo.id),
              popular: true,
              comboConfig: {
                num_entrees: combo.num_entrees,
                num_sides: combo.num_sides,
              }
            }));
          console.log("Combo products:", comboProducts);
        }

        // Transform API data to Product format
        const transformedProducts: Product[] = menuItems
          .filter((item: any) => {
            console.log("Item availability:", item.name, item.availability);
            return item.availability !== false;
          })
          .map((item: any) => {
            // Normalize category names (database uses singular, UI uses plural)
            const normalizeCategory = (cat: string): string => {
              const categoryMap: { [key: string]: string } = {
                'side': 'sides',
                'entree': 'entrees',
                'appetizer': 'appetizers',
                'drink': 'drinks',
                'combo': 'combos',
                // Also handle if they're already plural
                'sides': 'sides',
                'entrees': 'entrees',
                'appetizers': 'appetizers',
                'drinks': 'drinks',
                'combos': 'combos'
              };
              return categoryMap[cat?.toLowerCase()] || cat?.toLowerCase() || "unknown";
            };

            // Validate price and premium fields to prevent NaN issues
            const parsedPrice = typeof item.price === 'number' ? item.price : parseFloat(item.price);
            const validPrice = !isNaN(parsedPrice) ? parsedPrice : 0;

            const parsedPremiumCharge = typeof item.premium_charge === 'number' ? item.premium_charge : parseFloat(item.premium_charge);
            const validPremiumCharge = !isNaN(parsedPremiumCharge) ? parsedPremiumCharge : 1.3;

            const product = {
              id: String(item.id),
              name: item.name,
              description: item.description || `Delicious ${item.name}`,
              price: validPrice,
              category: normalizeCategory(item.category),
              image: item.image_url || getMenuItemImage(item.name, item.category),
              popular: item.popular || false,
              is_premium: item.is_premium || false,
              premium_charge: validPremiumCharge,
            };
            console.log("Transformed product:", product);
            return product;
          });

        console.log("Final products:", transformedProducts);

        // Merge combo products with transformed menu items
        const allProducts = [...comboProducts, ...transformedProducts];
        setProducts(allProducts);
        setError(null);
      } catch (err) {
        console.error("Error fetching menu items:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  // Fetch recent orders for order history
  const fetchRecentOrders = async () => {
    setOrdersLoading(true);
    try {
      const response = await authFetch(API_ENDPOINTS.ORDER.RECENT(100), {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch recent orders');
      }

      const data = await response.json();

      // Transform the data to match the Order interface
      const transformedOrders = data.map((order: any) => {
        let displayName = 'Guest';
        if (order.customer_name) {
          displayName = order.customer_name;
        } else if (order.employee_id != null) {
          displayName = `Employee #${order.employee_id}`;
        }

        return {
          id: order.id,
          items: [],
          orderDetails: {
            name: displayName,
            email: '',
            phone: '',
            address: '',
            deliveryMethod: order.order_type === 1 ? 'dine-in' : 'to-go',
            notes: order.order_status || '',
          },
          timestamp: new Date(order.order_timestamp),
          total: parseFloat(order.total_price) || 0,
        };
      });

      setRecentOrders(transformedOrders);
    } catch (err) {
      console.error('Error fetching recent orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Check for editOrder parameter and load the order
  useEffect(() => {
    const editOrderId = searchParams.get('editOrder');
    if (editOrderId && products.length > 0) {
      loadOrderForEditing(editOrderId);
      // Clear the URL parameter after loading
      setSearchParams({});
    }
  }, [searchParams, products]);

  const loadOrderForEditing = async (orderId: string) => {
    try {
      // Fetch the order details from the unfinished orders endpoint
      const response = await fetch(API_ENDPOINTS.ORDER.UNFINISHED, { credentials: "include" });
      if (!response.ok) {
        throw new Error("Failed to fetch order details");
      }

      const unfinishedOrders = await response.json();
      const orderIdNum = parseInt(orderId);
      const orderToEdit = unfinishedOrders.find((o: UnfinishedOrder) => {
        return o.id === orderIdNum || String(o.id) === String(orderId);
      });

      if (!orderToEdit) {
        alert("Order not found or is not in 'In Progress' status");
        return;
      }

      // Build cart from order
      const newCart: CartItem[] = [];

      // Helper function to map name to product
      const mapNameToProduct = (name: string): Product | undefined => {
        return products.find(p => p.name.toLowerCase() === name.toLowerCase());
      };

      // Combos
      orderToEdit.combos?.forEach((combo: any) => {
        const comboProduct = products.find(p => p.id === `combo${combo.combo_type_id}`);
        if (!comboProduct) {
          console.warn("Combo product not found for combo_type_id", combo.combo_type_id);
          return;
        }

        const sides: Product[] = [];
        const entrees: Product[] = [];

        combo.items.forEach((item: any) => {
          const target =
            item.type?.toLowerCase().includes("side") ? sides : entrees;
          const prod = mapNameToProduct(item.name);
          if (!prod) return;
          const qty = item.quantity || 1;
          for (let i = 0; i < qty; i++) {
            target.push(prod);
          }
        });

        const premiumCount = entrees.filter(e => isPremiumEntree(e, products.filter(p => p.category === "entrees"))).length;
        const actualPrice = comboProduct.price + premiumCount * PREMIUM_CHARGE;

        newCart.push({
          product: { ...comboProduct, price: actualPrice },
          quantity: 1,
          comboSelections: { side: sides[0], sides, entrees }
        });
      });

      // Standalone items
      orderToEdit.items?.forEach((item: any) => {
        const prod = mapNameToProduct(item.name);
        if (!prod) return;
        const qty = item.quantity || 1;
        newCart.push({ product: prod, quantity: qty });
      });

      setCart(newCart);
      setEditingOrderId(orderToEdit.id);
    } catch (err) {
      console.error("Error loading order for editing:", err);
      alert(`Failed to load order: ${err instanceof Error ? err.message : "Please try again."}`);
    }
  };

  const handleEditOrder = async (orderId: string) => {
    await loadOrderForEditing(orderId);
    // Switch back to POS view
    setShowOrderHistory(false);
  };

  const displayName =
    user.full_name?.trim() ?? user.email ?? String(user.employee_id ?? "");

  const addToCart = (product: Product) => {
    if (product.category === "combos") {
      setSelectedCombo(product);
      setComboBuilderOpen(true);
      return;
    }
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.product.id === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        return [...prevCart, { product, quantity: 1 }];
      }
    });
  };

  const addComboToCart = (combo: Product, selections: ComboSelection) => {
    const actualPrice = calculateComboPrice(combo.price, selections.entrees);
    const comboWithPrice = { ...combo, price: actualPrice };
    setCart(prevCart => [...prevCart, { product: comboWithPrice, quantity: 1, comboSelections: selections }]);
  };

  const updateComboInCart = (selections: ComboSelection) => {
    if (editingComboIndex === null) return;
    setCart(prevCart => {
      const newCart = [...prevCart];
      const item = newCart[editingComboIndex];

      // Get base price by subtracting old premium charges
      const oldPremiumCount = countPremiumItems(item.comboSelections?.entrees || []);
      const oldPremiumCharge = (item.comboSelections?.entrees || []).reduce((sum, e) => sum + getPremiumCharge(e), 0);
      const basePrice = item.product.price - oldPremiumCharge;

      const actualPrice = calculateComboPrice(basePrice, selections.entrees);
      newCart[editingComboIndex] = {
        ...item,
        product: { ...item.product, price: actualPrice },
        comboSelections: selections
      };
      return newCart;
    });
    setEditingComboIndex(null);
  };

  const handleEditCombo = (index: number) => {
    const item = cart[index];
    if (item.comboSelections) {
      setSelectedCombo(item.product);
      setEditingComboIndex(index);
      setComboBuilderOpen(true);
    }
  };

  const removeItemCompletely = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.product.id !== productId));
  };

  const clearOrder = () => {
    setCart([]);
  };

  const updateQuantity = (index: number, newQuantity: number) => {
    setCart(prevCart => {
      const newCart = [...prevCart];
      newCart[index] = { ...newCart[index], quantity: newQuantity };
      return newCart;
    });
  };

  const handleCloseOrderConfirmation = () => {
    setOrderConfirmation(null);
  };

  const handlePrintReceipt = () => {
    // For now, just show an alert. In a real implementation, this would trigger printing
    alert(`Printing receipt for order ${orderConfirmation?.orderNumber}`);
    handleCloseOrderConfirmation();
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutOpen(true);
  };

  const handleUpdateOrder = async () => {
    if (cart.length === 0) return;
    if (!editingOrderId) return;

    const totalPrice = cart.reduce((sum, item) => {
      const itemPrice = item.product.price * item.quantity;
      if (isNaN(itemPrice)) {
        console.error('NaN price detected for item:', item.product.name, item.product.price);
        return sum;
      }
      return sum + itemPrice;
    }, 0);

    setProcessingOrder(true);
    try {
      // Transform cart items into the API format
      const orderItems = cart.map(item => {
        let comboTypeId: number;
        if (item.product.category === "combos") {
          const idMatch = item.product.id.match(/\d+/);
          comboTypeId = idMatch ? parseInt(idMatch[0]) : 1;
        } else {
          comboTypeId = 5; // A la carte
        }

        const comboItems: { menu_item_id: number; quantity: number }[] = [];

        if (item.product.category === "combos" && item.comboSelections) {
          const sidesToAdd = item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : []);
          sidesToAdd.forEach(side => {
            const sideId = parseInt(side.id.replace(/[^0-9]/g, ""));
            comboItems.push({
              menu_item_id: sideId,
              quantity: 1
            });
          });

          item.comboSelections.entrees.forEach(entree => {
            const entreeId = parseInt(entree.id.replace(/[^0-9]/g, ""));
            comboItems.push({
              menu_item_id: entreeId,
              quantity: 1
            });
          });
        } else {
          const itemId = parseInt(item.product.id.replace(/[^0-9]/g, ""));
          comboItems.push({
            menu_item_id: itemId,
            quantity: item.quantity
          });
        }

        return {
          combo_type_id: comboTypeId,
          combo_items: comboItems
        };
      });

      const payload = {
        employee_id: user.user_id,
        order_type: 1, // Default to dine-in for edits
        order: {
          items: orderItems,
          payment: {
            method: "card" // Default payment method for edits
          }
        }
      };

      const response = await fetch(API_ENDPOINTS.ORDER.EDIT(editingOrderId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update order");
      }

      const apiResponse = await response.json();

      const newOrder: Order = {
        id: String(editingOrderId),
        items: [...cart],
        orderDetails: {
          name: "Guest",
          email: "",
          phone: "",
          address: "",
          deliveryMethod: "dine-in",
          orderType: "dine-in",
          notes: ""
        },
        timestamp: new Date(),
        total: totalPrice,
      };

      setOrderConfirmation({
        orderId: newOrder.id,
        orderNumber: `#${String(editingOrderId).padStart(4, '0')}`,
        orderType: "dine-in"
      });

      onOrderComplete(newOrder);
      setCart([]);
      setEditingOrderId(null);

      // Refresh order history if it's open
      if (showOrderHistory) {
        fetchRecentOrders();
      }
    } catch (err) {
      console.error("Error updating order:", err);
      alert(`Failed to update order: ${err instanceof Error ? err.message : "Please try again."}`);
    } finally {
      setProcessingOrder(false);
    }
  };

  const handleOrderConfirm = async (orderDetails: OrderDetails) => {
    const totalPrice = cart.reduce((sum, item) => {
      const itemPrice = item.product.price * item.quantity;
      if (isNaN(itemPrice)) {
        console.error('NaN price detected for item:', item.product.name, item.product.price);
        return sum; // Skip this item to prevent NaN contamination
      }
      return sum + itemPrice;
    }, 0);

    setProcessingOrder(true);
    try {
      // Transform cart items into the new API format
      const orderItems = cart.map(item => {
        // Extract combo type ID from product ID (e.g., "combo1" -> 1)
        let comboTypeId: number;
        if (item.product.category === "combos") {
          const idMatch = item.product.id.match(/\d+/);
          comboTypeId = idMatch ? parseInt(idMatch[0]) : 1;
          console.log(`Combo: ${item.product.name}, ID: ${item.product.id}, combo_type_id: ${comboTypeId}`);
        } else {
          comboTypeId = 5; // A la carte combo type ID
        }

        // Build combo_items array
        const comboItems: { menu_item_id: number; quantity: number }[] = [];

        if (item.product.category === "combos" && item.comboSelections) {
          const sidesToAdd = item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : []);
          // Determine if this is a half-and-half order (2 different sides for a single-side combo)
          const idMatch = item.product.id.match(/\d+/);
          const comboId = idMatch ? parseInt(idMatch[0]) : 1;
          // Bowl, Plate, Bigger Plate have num_sides=1, so 2 sides means half-and-half
          const isHalfAndHalf = sidesToAdd.length === 2 && comboId !== 4; // combo 4 is Family Meal with 2 full sides
          sidesToAdd.forEach(side => {
            const sideId = parseInt(side.id.replace(/[^0-9]/g, ""));
            comboItems.push({
              menu_item_id: sideId,
              quantity: 1
            });
          });

          item.comboSelections.entrees.forEach(entree => {
            const entreeId = parseInt(entree.id.replace(/[^0-9]/g, ""));
            comboItems.push({
              menu_item_id: entreeId,
              quantity: 1
            });
          });
        } else {
          const itemId = parseInt(item.product.id.replace(/[^0-9]/g, ""));
          comboItems.push({
            menu_item_id: itemId,
            quantity: item.quantity
          });
        }

        return {
          combo_type_id: comboTypeId,
          combo_items: comboItems
        };
      });

      const paymentMethod = orderDetails.paymentMethod || "card";
      const payload = {
        employee_id: user.user_id,
        order_type: orderDetails.orderType === "dine-in" ? 1 : 2,
        order: {
          items: orderItems,
          payment: {
            method: paymentMethod
          }
        }
      };

      const isEditing = editingOrderId !== null;
      const endpoint = isEditing
        ? API_ENDPOINTS.ORDER.EDIT(editingOrderId)
        : API_ENDPOINTS.ORDER.CREATE;
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to ${isEditing ? "update" : "create"} order`);
      }

      const apiResponse = await response.json();

      const newOrder: Order = {
        id: String(apiResponse.order_id || editingOrderId || Date.now()),
        items: [...cart],
        orderDetails,
        timestamp: new Date(),
        total: totalPrice,
      };

      setOrderConfirmation({
        orderId: newOrder.id,
        orderNumber: `#${String(apiResponse.order_id || editingOrderId || Date.now()).padStart(4, '0')}`,
        orderType: orderDetails.orderType
      });

      onOrderComplete(newOrder);
      setCart([]);
      setCheckoutOpen(false);
      setEditingOrderId(null);
    } catch (err) {
      console.error("Error creating order:", err);
      alert(`Failed to ${editingOrderId ? "update" : "create"} order: ${err instanceof Error ? err.message : "Please try again."}`);
    } finally {
      setProcessingOrder(false);
    }
  };

  const categories = [
    { value: "combos", label: "Combos" },
    { value: "entrees", label: "Entrees" },
    { value: "sides", label: "Sides" },
    { value: "appetizers", label: "Appetizers" },
    { value: "drinks", label: "Drinks" }
  ];

  const sides = products
    .filter(p => p.category === "sides")
    .sort((a, b) => {
      // Extract numeric ID for sorting
      const aNum = parseInt(a.id.replace(/[^\d]/g, '')) || 0;
      const bNum = parseInt(b.id.replace(/[^\d]/g, '')) || 0;
      return aNum - bNum;
    });
  const entrees = products
    .filter(p => p.category === "entrees")
    .sort((a, b) => {
      // Extract numeric ID for sorting
      const aNum = parseInt(a.id.replace(/[^\d]/g, '')) || 0;
      const bNum = parseInt(b.id.replace(/[^\d]/g, '')) || 0;
      return aNum - bNum;
    });

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b bg-background">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
            <h1>Panda Express Cashier Terminal</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{displayName}</span>
            {user.role === "cashier" && (
              <Button
                variant={showOrderHistory ? "default" : "outline"}
                className="h-11 min-w-[44px]"
                onClick={() => {
                  if (!showOrderHistory) {
                    fetchRecentOrders();
                  }
                  setShowOrderHistory(!showOrderHistory);
                }}
              >
                <History className="w-4 h-4 mr-2" />
                {showOrderHistory ? "Back to POS" : "Orders"}
              </Button>
            )}
            {(user.role === "admin" || user.role === "manager") && (
              <Button variant="outline" className="h-11 min-w-[44px]" onClick={onOpenManager}>
                Manager
              </Button>
            )}
            <Button variant="outline" className="h-11 min-w-[44px]" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {showOrderHistory ? (
        /* Order History View */
        <div className="flex-1 overflow-hidden p-4">
          <OrdersTab
            recentOrders={recentOrders}
            isLoading={ordersLoading}
            onFetchRecentOrders={fetchRecentOrders}
            userRole="cashier"
            onEditOrder={handleEditOrder}
          />
        </div>
      ) : (
        /* POS View */
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col overflow-hidden">
            <Tabs defaultValue="combos" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b bg-background">
                <TabsList className="w-full grid grid-cols-5 h-14 p-1">
                  {categories.map(category => (
                    <TabsTrigger key={category.value} value={category.value} className="text-base">
                      {category.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              {categories.map(category => (
                <TabsContent key={category.value} value={category.value} className="flex-1 overflow-hidden mt-0">
                  <ScrollArea className="h-full">
                    {loading ? (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-muted-foreground">Loading menu items...</p>
                      </div>
                    ) : error ? (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-red-600">{error}</p>
                      </div>
                    ) : (
                      <div className="p-4 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {products
                          .filter(product => product.category === category.value)
                          .sort((a, b) => {
                            // Extract numeric ID for sorting
                            const aNum = parseInt(a.id.replace(/[^\d]/g, '')) || 0;
                            const bNum = parseInt(b.id.replace(/[^\d]/g, '')) || 0;
                            return aNum - bNum;
                          })
                          .map(product => (
                            <POSMenuButton key={product.id} product={product} onAdd={() => addToCart(product)} />
                          ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              ))}
          </Tabs>
        </div>

          <div className="w-96 flex-shrink-0 flex flex-col overflow-hidden">
          {editingOrderId && (
            <div className="px-4 py-2 bg-orange-50 border-b border-orange-200 flex-shrink-0">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-orange-600 border-orange-600">
                  Editing Order #{editingOrderId}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearOrder();
                    setEditingOrderId(null);
                  }}
                  className="text-xs"
                >
                  Cancel Edit
                </Button>
              </div>
            </div>
          )}
          <div className="flex-1 min-h-0">
            <CurrentOrder
              items={cart}
              onRemoveItem={removeItemCompletely}
              onCheckout={handleCheckout}
              onClearOrder={() => {
                clearOrder();
                setEditingOrderId(null);
              }}
              onEditCombo={handleEditCombo}
              onUpdateQuantity={updateQuantity}
              entrees={products.filter(p => p.category === 'entrees')}
              isEditingOrder={editingOrderId !== null}
              onUpdateOrder={handleUpdateOrder}
            />
          </div>
          </div>
        </div>
      )}

      <CheckoutForm
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        onConfirm={handleOrderConfirm}
        processing={processingOrder}
      />

      {selectedCombo && (
        <ComboBuilder
          open={comboBuilderOpen}
          onClose={() => {
            setComboBuilderOpen(false);
            setEditingComboIndex(null);
          }}
          combo={selectedCombo}
          sides={sides}
          entrees={entrees}
          onAddToCart={addComboToCart}
          editMode={editingComboIndex !== null}
          initialSelections={editingComboIndex !== null ? cart[editingComboIndex].comboSelections : undefined}
          onUpdateCart={updateComboInCart}
        />
      )}

      {orderConfirmation && (
        <OrderConfirmationDialog
          open={!!orderConfirmation}
          onClose={handleCloseOrderConfirmation}
          orderNumber={orderConfirmation.orderNumber}
          orderType={orderConfirmation.orderType}
          onPrintReceipt={handlePrintReceipt}
        />
      )}
    </div>
  );
}
