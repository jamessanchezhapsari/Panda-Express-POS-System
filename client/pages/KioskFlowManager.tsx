/**
 * @fileoverview Kiosk ordering flow manager component.
 * Manages the complete self-service ordering experience including menu browsing,
 * combo building, cart management, checkout, and order completion.
 * @module pages/KioskFlowManager
 */

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { KioskMenuPage } from "./KioskMenuPage";
import { BuildItemSheet, ComboSelection } from "@/components/kiosk/BuildItemSheet";
import { ComboSelection as CashierComboSelection } from "@/components/ComboBuilder";
import { CartSheet } from "@/components/kiosk/CartSheet";
import { UpsellSheet, UpgradeOption } from "@/components/kiosk/UpsellSheet";
import { CheckoutSheet } from "@/components/kiosk/CheckoutSheet";
import { SuccessSheet } from "@/components/kiosk/SuccessSheet";
import { InactivityModal } from "@/components/kiosk/InactivityModal";
import { QuickAddSheet } from "@/components/kiosk/QuickAddSheet";
import { RewardsSheet } from "@/components/kiosk/RewardsSheet";
import { CartItem, Product } from "../types";
import { toast } from "sonner";
import { useCustomer } from "../contexts/CustomerContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useAccessibility } from "../contexts/AccessibilityContext";
import { useTextToSpeech } from "../contexts/TextToSpeechContext";
import { translatePage } from "../utils/translate";
import {
  getMenuItemsByCategory,
  type QuickAddCategory,
  isPremiumMenuItem,
} from "@/data/kioskItems";
import { calculateComboPrice } from "@/utils/premiumCalculations";
import { API_BASE_URL, API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";

/** Base URL for API requests. */
const BASE = API_BASE_URL;

/** Stable reference for event listener cleanup. */
let handleInteractionCallback: ((event: Event) => void) | null = null;

/**
 * Props for the KioskFlowManager component.
 * @interface KioskFlowManagerProps
 */
interface KioskFlowManagerProps {
  /** Callback invoked when the user navigates back to the gateway screen. */
  onBackToGateway: () => void;
}

/**
 * Available combo types for ordering.
 * @typedef {('bowl'|'plate'|'bigger-plate'|'family-meal'|null)} ComboType
 */
type ComboType = "bowl" | "plate" | "bigger-plate" | "family-meal" | null;

/** Categories available for quick add items. */
const QUICK_ADD_CATEGORIES: QuickAddCategory[] = [
  "sides",
  "appetizers",
  "drinks",
  "entrees",
];

/** Default combo products for cart display. Populated from API on mount. */
const defaultComboProducts: Record<string, Product> = {
  bowl: {
    id: "combo1",
    name: "Bowl",
    description: "1 Side & 1 Entree",
    price: 8.50,
    category: "combos",
    image: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4"
  },
  plate: {
    id: "combo2",
    name: "Plate",
    description: "1 Side & 2 Entrees",
    price: 10.10,
    category: "combos",
    image: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d"
  },
  "bigger-plate": {
    id: "combo3",
    name: "Bigger Plate",
    description: "1 Side & 3 Entrees",
    price: 11.70,
    category: "combos",
    image: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399"
  },
  "family-meal": {
    id: "combo-family",
    name: "Family Meal",
    description: "2 Sides & 3 Large Entrees",
    price: 38.0,
    category: "combos",
    image: "https://olo-images-live.imgix.net/9e/9edbbda5f34b4658a72a72e47cbc5137.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=39bd15bddc7d4d03087e50b409c042ce"
  },
};

/** Display titles and subtitles for quick add category sheets. */
const quickAddDescriptions: Record<QuickAddCategory, { title: string; subtitle: string }> = {
  sides: {
    title: "Sides",
    subtitle: "Fried Rice, Chow Mein, Super Greens and more",
  },
  appetizers: {
    title: "Appetizers",
    subtitle: "Egg rolls, rangoons and crispy bites",
  },
  drinks: {
    title: "Drinks",
    subtitle: "Fountain drinks, bottled water and more",
  },
  entrees: {
    title: "À La Carte Entrees",
    subtitle: "Order individual entrees by the serving",
  },
};

/** Translation dictionary for toast messages by language. */
const toastTranslations: Record<string, Record<string, string>> = {
  "Category coming soon!": { es: "¡Categoría próximamente!", fr: "Catégorie bientôt!", zh: "类别即将推出！" },
  "Added to cart!": { es: "¡Agregado al carrito!", fr: "Ajouté au panier!", zh: "已添加到购物车！" },
  "Bundle added!": { es: "¡Paquete agregado!", fr: "Paquet ajouté!", zh: "捆绑已添加！" },
  "Item removed": { es: "Artículo eliminado", fr: "Élément supprimé", zh: "项目已移除" },
  "Processing order...": { es: "Procesando pedido...", fr: "Commande en cours...", zh: "正在处理订单..." }
};

/** Duration in milliseconds before showing inactivity warning. */
const LOGIN_IDLE_DURATION_MS = 90_000;

/**
 * Translates a dynamic string to the target language.
 * @param {string} text - The text to translate.
 * @param {string} lang - Target language code.
 * @returns {string} Translated text or original if not found.
 */
function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return toastTranslations[text]?.[lang] || text;
}

// Navigation state from KioskIdleScreen for seasonal item selection
interface SeasonalNavigationState {
  seasonalItem?: { id: number; name: string; category: string; price: number; is_seasonal: boolean };
  openSheet?: "combo" | "quickadd";
  comboType?: "bowl" | "plate" | "bigger-plate" | "family-meal";
  prePopulateEntree?: boolean;
  quickAddCategory?: QuickAddCategory;
}

/**
 * Kiosk flow manager component handling the complete ordering experience.
 * Manages state for combo building, cart, checkout, and order submission.
 * Includes inactivity detection, multi-language support, and accessibility features.
 *
 * @param {KioskFlowManagerProps} props - Component props.
 * @returns {JSX.Element} The kiosk ordering flow interface.
 */
export function KioskFlowManager({ onBackToGateway }: KioskFlowManagerProps) {
  const location = useLocation();
  const [cart, setCart] = useState<CartItem[]>([]);
  const { customer, updatePoints, logout } = useCustomer();
  const { currentLang, setLanguage } = useLanguage();
  const { highContrast, colorBlindMode, textSize, resetToDefaults } = useAccessibility();
  const { textToSpeechEnabled, resetToDefaults: resetTTSToDefaults } = useTextToSpeech();
  const [rewardsOpen, setRewardsOpen] = useState(false);

  const processedNavigationState = useRef(false);
  const [preSelectedSeasonalItem, setPreSelectedSeasonalItem] = useState<Product | null>(null);

  const customerRef = useRef(customer);
  useEffect(() => {
    customerRef.current = customer;
  }, [customer]);

  // Menu items state
  const [sideItems, setSideItems] = useState<Product[]>([]);
  const [entreeItems, setEntreeItems] = useState<Product[]>([]);
  const [appetizerItems, setAppetizerItems] = useState<Product[]>([]);
  const [drinkItems, setDrinkItems] = useState<Product[]>([]);
  const [menuItemsLoading, setMenuItemsLoading] = useState(true);
  const [comboProductsState, setComboProductsState] = useState<Record<string, Product>>(defaultComboProducts);

  // Load menu items on mount
  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        const [sides, entrees, appetizers, drinks] = await Promise.all([
          getMenuItemsByCategory("side"),
          getMenuItemsByCategory("entree"),
          getMenuItemsByCategory("appetizer"),
          getMenuItemsByCategory("drink"),
        ]);
        setSideItems(sides);
        setEntreeItems(entrees);
        setAppetizerItems(appetizers);
        setDrinkItems(drinks);
        // Fetch combo types to populate combo base prices
        try {
          const res = await authFetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" });
          if (res.ok) {
            const comboTypes = await res.json();
            const updated: Record<string, Product> = { ...defaultComboProducts };
            comboTypes.forEach((ct: any, idx: number) => {
              const key = ct.name.toLowerCase().replace(/ /g, "-");
              const base = parseFloat(String(ct.base_price));
              if (!isNaN(base) && updated[key]) {
                updated[key] = { ...updated[key], price: base };
              } else if (!isNaN(base)) {
                // create a minimal product entry if missing
                updated[key] = {
                  id: `combo-${idx}`,
                  name: ct.name,
                  description: `${ct.num_sides} Side & ${ct.num_entrees} Entree`,
                  price: base,
                  category: "combos",
                  image: updated[key]?.image ?? "",
                };
              } else {
                // Log error if base price is invalid
                console.error(`Invalid base price for combo ${ct.name}: ${ct.base_price}`);
              }
            });
            setComboProductsState(updated);
          } else {
            console.error("Failed to fetch combo types:", res.status);
          }
        } catch (err) {
          console.error("Error fetching combo types:", err);
        }
      } catch (error) {
        console.error("Failed to load menu items:", error);
      } finally {
        setMenuItemsLoading(false);
      }
    };

    loadMenuItems();
  }, []);

  const quickAddProducts = useMemo<Record<QuickAddCategory, Product[]>>(
    () => ({
      sides: sideItems,
      appetizers: appetizerItems,
      drinks: drinkItems,
      entrees: entreeItems,
    }),
    [sideItems, entreeItems, appetizerItems, drinkItems],
  );

  // Process navigation state from KioskIdleScreen (seasonal item selection)
  useEffect(() => {
    // Only process once and only when menu items are loaded
    if (processedNavigationState.current || menuItemsLoading) return;

    const navState = location.state as SeasonalNavigationState | null;
    if (!navState?.seasonalItem) return;

    processedNavigationState.current = true;

    const { seasonalItem, openSheet, comboType, prePopulateEntree, quickAddCategory: navQuickAddCategory } = navState;

    // Convert seasonal item to Product format
    const seasonalProduct: Product = {
      id: String(seasonalItem.id),
      name: seasonalItem.name,
      description: `Limited time ${seasonalItem.category}`,
      price: seasonalItem.price,
      category: seasonalItem.category,
      image: "", // Will use fallback image
    };

    console.log("[KioskFlowManager] Processing navigation state:", navState);

    // Set the pre-selected seasonal item
    setPreSelectedSeasonalItem(seasonalProduct);

    // Handle different sheet types
    if (openSheet === "combo" && comboType) {
      // Open combo builder with seasonal entree pre-selected
      setCurrentComboType(comboType);
      if (prePopulateEntree) {
        setPrePopulateData({ sides: [], entrees: [seasonalProduct] });
      }
      // Small delay to ensure state is set before opening
      setTimeout(() => {
        setBuildItemOpen(true);
      }, 100);
    } else if (openSheet === "quickadd" && navQuickAddCategory) {
      // Open quick add sheet with the seasonal item pre-selected
      setQuickAddCategory(navQuickAddCategory);
      // Small delay to ensure state is set before opening
      setTimeout(() => {
        setQuickAddOpen(true);
      }, 100);
    }

    // Clear the navigation state to prevent re-processing on re-renders
    window.history.replaceState({}, document.title);
  }, [location.state, menuItemsLoading]);

  // Sheet states
  const [buildItemOpen, setBuildItemOpen] = useState(false);
  const [currentComboType, setCurrentComboType] = useState<ComboType>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [orderId, setOrderId] = useState<number | undefined>(undefined);
  const [showUpsell, setShowUpsell] = useState(true);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [pointsSpent, setPointsSpent] = useState(0);
  const [quickAddCategory, setQuickAddCategory] = useState<QuickAddCategory | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [processingOrder, setProcessingOrder] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false); // bowl reward
  const [rangoonRewardClaimed, setRangoonRewardClaimed] = useState(false);
  const [buildingReward, setBuildingReward] = useState(false); // legacy builder flow

  // Upsell state tracking - track which upsell types have been shown
  const [shownUpsells, setShownUpsells] = useState<Set<string>>(new Set());
  const [currentUpgradeOptions, setCurrentUpgradeOptions] = useState<UpgradeOption[]>([]);
  const [isALaCarteUpsell, setIsALaCarteUpsell] = useState(false);
  const [itemToReplace, setItemToReplace] = useState<{ index: number; originalItem: CartItem } | null>(null);
  const [prePopulateData, setPrePopulateData] = useState<{ sides?: Product[]; entrees?: Product[] } | null>(null);

  // Inactivity modal state
  const [showInactivityModal, setShowInactivityModal] = useState(false);
  const inactivityTimeoutRefVar = useRef<NodeJS.Timeout | null>(null);

  // Store timeout IDs for cleanup
  const [redirectTimeoutId, setRedirectTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [statusTimeoutId, setStatusTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const loginIdleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [loginEngaged, setLoginEngaged] = useState(false);

  const resetAccessibilityAndLanguage = useCallback(() => {
    resetToDefaults();
    resetTTSToDefaults();
    localStorage.setItem("kiosk-language", "en");
    setLanguage("en");
  }, [resetToDefaults, resetTTSToDefaults, setLanguage]);

  const navigateToGateway = useCallback(() => {
    resetAccessibilityAndLanguage();
    onBackToGateway();
  }, [resetAccessibilityAndLanguage, onBackToGateway]);

  const clearLoginIdleTimeout = useCallback(() => {
    if (loginIdleTimeoutRef.current) {
      clearTimeout(loginIdleTimeoutRef.current);
      loginIdleTimeoutRef.current = null;
    }
  }, []);

  const clearRedirectTimeout = useCallback(() => {
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      setRedirectTimeoutId(null);
    }
  }, [redirectTimeoutId]);

  const handleSuccessRedirect = useCallback(async () => {
    clearRedirectTimeout();
    clearLoginIdleTimeout();
    setLoginEngaged(false);

    setCart([]);
    setShowUpsell(true);
    setShownUpsells(new Set());
    setSuccessOpen(false);

    const currentCustomer = customerRef.current;
    if (currentCustomer) {
      await logout();
    }

    navigateToGateway();
  }, [clearRedirectTimeout, clearLoginIdleTimeout, logout, navigateToGateway]);

  const scheduleLoginIdleTimeout = useCallback(() => {
    if (!successOpen) return;
    clearLoginIdleTimeout();
    const timeout = setTimeout(() => {
      console.log(`[KioskFlowManager] ${LOGIN_IDLE_DURATION_MS/1000} second login idle timeout on success screen - redirecting to home and logging off`);
      handleSuccessRedirect();
    }, LOGIN_IDLE_DURATION_MS);
    loginIdleTimeoutRef.current = timeout;
  }, [successOpen, clearLoginIdleTimeout, handleSuccessRedirect]);

  const startSuccessRedirectTimer = useCallback((durationMs: number) => {
    clearRedirectTimeout();
    const timeout = setTimeout(() => {
      console.log(`[KioskFlowManager] ${durationMs/1000} second timeout on success screen - redirecting to home and logging off`);
      handleSuccessRedirect();
    }, durationMs);
    setRedirectTimeoutId(timeout);
  }, [clearRedirectTimeout, handleSuccessRedirect]);

  const handleSuccessLoginActivity = useCallback(() => {
    if (!successOpen) return;
    if (!loginEngaged) {
      setLoginEngaged(true);
      clearRedirectTimeout();
    }
    scheduleLoginIdleTimeout();
  }, [successOpen, loginEngaged, clearRedirectTimeout, scheduleLoginIdleTimeout]);

  const handleLoginFlowComplete = useCallback(() => {
    if (!successOpen) return;
    setLoginEngaged(false);
    clearLoginIdleTimeout();
    const duration = customerRef.current ? 12000 : 25000;
    startSuccessRedirectTimer(duration);
  }, [successOpen, clearLoginIdleTimeout, startSuccessRedirectTimer]);

  useEffect(() => {
    if (successOpen && !loginEngaged && !redirectTimeoutId) {
      const duration = customer ? 12000 : 25000;
      startSuccessRedirectTimer(duration);
    }
  }, [successOpen, loginEngaged, redirectTimeoutId, startSuccessRedirectTimer, customer]);

  // Clear any pending timeouts when their ids change and on unmount
  useEffect(() => {
    return () => {
      if (redirectTimeoutId) {
        clearTimeout(redirectTimeoutId);
      }
      if (statusTimeoutId) {
        clearTimeout(statusTimeoutId);
      }
      if (inactivityTimeoutRefVar.current) {
        clearTimeout(inactivityTimeoutRefVar.current);
      }
      if (loginIdleTimeoutRef.current) {
        clearTimeout(loginIdleTimeoutRef.current);
      }
    };
  }, [redirectTimeoutId, statusTimeoutId]);

  // On mount, reset cart and close modals, and translate if needed
  useEffect(() => {
    setCart([]);
    setShowUpsell(true);
    setShownUpsells(new Set()); // Reset shown upsells on mount
    setBuildItemOpen(false);
    setCartOpen(false);
    setUpsellOpen(false);
    setCheckoutOpen(false);
    setSuccessOpen(false);
    setPointsEarned(0);
    setPointsSpent(0);
    setRewardClaimed(false);
    setRangoonRewardClaimed(false);
    setBuildingReward(false);
    setShowInactivityModal(false);
    setCurrentComboType(null);

    // If not English, translate page content
    if (currentLang !== "en") {
      setTimeout(() => {
        translatePage(currentLang);
      }, 150);
    }
  }, []); // Run only once on mount

  // Translate page when language changes
  useEffect(() => {
    if (currentLang !== "en") {
      setTimeout(() => {
        translatePage(currentLang);
      }, 100);
    }
  }, [currentLang]);

  // Set up inactivity detection when component mounts (only once)
  useEffect(() => {
    const handleInteraction = () => {
      // Always reset timer when user interacts
      if (inactivityTimeoutRefVar.current) {
        clearTimeout(inactivityTimeoutRefVar.current);
      }

      // Set new timeout for 60 seconds
      const timeout = setTimeout(() => {
        setShowInactivityModal(true);
      }, 60000); // 60 seconds

      inactivityTimeoutRefVar.current = timeout;
    };

    // Initialize timer on first mount
    handleInteraction();

    // Store reference for cleanup
    handleInteractionCallback = handleInteraction;

    // Listen for user interactions
    document.addEventListener("click", handleInteraction);
    document.addEventListener("touchstart", handleInteraction);
    document.addEventListener("keydown", handleInteraction);

    // Only cleanup on unmount
    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
      handleInteractionCallback = null;
    };
  }, []); // Empty dependency - only runs once on mount

  const handleInactivityTimeout = () => {
    // Clear all timeouts immediately
    if (inactivityTimeoutRefVar.current) {
      clearTimeout(inactivityTimeoutRefVar.current);
      inactivityTimeoutRefVar.current = null;
    }
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      setRedirectTimeoutId(null);
    }
    if (statusTimeoutId) {
      clearTimeout(statusTimeoutId);
      setStatusTimeoutId(null);
    }
    clearLoginIdleTimeout();
    setLoginEngaged(false);

    // Close modal
    setShowInactivityModal(false);

    // Clear the cart
    setCart([]);
    setShowUpsell(true);
    setShownUpsells(new Set()); // Reset shown upsells on timeout
    setBuildItemOpen(false);
    setCartOpen(false);
    setUpsellOpen(false);
    setCheckoutOpen(false);
    setSuccessOpen(false);

    // Logout customer if logged in (fire and forget - don't await)
    if (customer) {
      logout();
    }

    // Return kiosk to gateway with default accessibility settings
    navigateToGateway();
  };

  const handleInactivityInteract = () => {
    // User clicked "I am here!" - reset timer and close modal
    setShowInactivityModal(false);

    // Clear existing timeout
    if (inactivityTimeoutRefVar.current) {
      clearTimeout(inactivityTimeoutRefVar.current);
    }

    // Set new timeout for 60 seconds
    const timeout = setTimeout(() => {
      setShowInactivityModal(true);
    }, 60000);

    inactivityTimeoutRefVar.current = timeout;
  };

  const addItemToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const incomingQty = Math.max(1, item.quantity || 1);
        const isComboItem = item.product.category === "combos" || !!item.comboSelections;

        if (!isComboItem) {
          const existingIndex = prev.findIndex(
            (existing) =>
              !existing.comboSelections &&
              existing.product.id === item.product.id,
          );

          if (existingIndex !== -1) {
            const updated = [...prev];
            const current = updated[existingIndex];
            updated[existingIndex] = {
              ...current,
              quantity: (current.quantity || 0) + incomingQty,
            };
            return updated;
          }
        }

        const newCart = [...prev, { ...item, quantity: incomingQty }];

        // Determine if we should show an upsell
        const shouldTriggerUpsell = prev.length === 0 || (prev.length > 0 && !isComboItem);

        if (shouldTriggerUpsell) {
          const upgradeOptions = determineUpgradeOptions(item);
          if (upgradeOptions.length > 0) {
            setTimeout(() => {
              setCurrentUpgradeOptions(upgradeOptions);
              setIsALaCarteUpsell(!isComboItem);
              setItemToReplace({ index: newCart.length - 1, originalItem: item });
              setUpsellOpen(true);
            }, 100);
          }
        }

        return newCart;
      });
    },
    []
  );

  // Function to determine upgrade options based on the item added
  const determineUpgradeOptions = (item: CartItem): UpgradeOption[] => {
    const category = item.product.category;
    const productName = item.product.name.toLowerCase();

    // Bowl → Plate or Bigger Plate
    if (category === "combos" && productName.includes("bowl")) {
      const upsellKey = "bowl-upgrade";
      if (shownUpsells.has(upsellKey)) return [];

      setShownUpsells(prev => new Set(prev).add(upsellKey));

      const platePrice = comboProductsState["plate"]?.price || 10.10;
      const biggerPlatePrice = comboProductsState["bigger-plate"]?.price || 11.70;
      const bowlPrice = item.product.price;

      return [
        {
          comboType: "plate",
          name: "Plate",
          description: "1 Side & 2 Entrees",
          price: platePrice,
          image: comboProductsState["plate"]?.image || "",
          priceDifference: platePrice - bowlPrice
        },
        {
          comboType: "bigger-plate",
          name: "Bigger Plate",
          description: "1 Side & 3 Entrees",
          price: biggerPlatePrice,
          image: comboProductsState["bigger-plate"]?.image || "",
          priceDifference: biggerPlatePrice - bowlPrice
        }
      ];
    }

    // Plate → Bigger Plate
    if (category === "combos" && productName.includes("plate") && !productName.includes("bigger")) {
      const upsellKey = "plate-upgrade";
      if (shownUpsells.has(upsellKey)) return [];

      setShownUpsells(prev => new Set(prev).add(upsellKey));

      const biggerPlatePrice = comboProductsState["bigger-plate"]?.price || 11.70;
      const platePrice = item.product.price;

      return [
        {
          comboType: "bigger-plate",
          name: "Bigger Plate",
          description: "1 Side & 3 Entrees",
          price: biggerPlatePrice,
          image: comboProductsState["bigger-plate"]?.image || "",
          priceDifference: biggerPlatePrice - platePrice
        }
      ];
    }

    // À la carte side or entree → Bowl or Plate
    if (category === "side" || category === "entree") {
      const upsellKey = "alacarte-upgrade";
      if (shownUpsells.has(upsellKey)) return [];

      setShownUpsells(prev => new Set(prev).add(upsellKey));

      const bowlPrice = comboProductsState["bowl"]?.price || 8.50;
      const platePrice = comboProductsState["plate"]?.price || 10.10;
      const alaCartePrice = item.product.price;

      return [
        {
          comboType: "bowl",
          name: "Bowl",
          description: "1 Side & 1 Entree",
          price: bowlPrice,
          image: comboProductsState["bowl"]?.image || "",
          priceDifference: bowlPrice - alaCartePrice
        },
        {
          comboType: "plate",
          name: "Plate",
          description: "1 Side & 2 Entrees",
          price: platePrice,
          image: comboProductsState["plate"]?.image || "",
          priceDifference: platePrice - alaCartePrice
        }
      ];
    }

    return [];
  };

  const isQuickAddCategory = (category: string): category is QuickAddCategory =>
    QUICK_ADD_CATEGORIES.includes(category as QuickAddCategory);

  const handleSelectCategory = (category: string) => {
    if (
      category === "bowl" ||
      category === "plate" ||
      category === "bigger-plate" ||
      category === "family-meal"
    ) {
      setCurrentComboType(category);
      setBuildItemOpen(true);
    } else if (isQuickAddCategory(category)) {
      setQuickAddCategory(category);
      setQuickAddOpen(true);
    } else {
      toast.info(translateDynamicString("Category coming soon!", currentLang));
    }
  };

  const openRewards = () => {
    if (!customer) {
      toast.info("Please sign in to view rewards.");
      return;
    }
    setRewardsOpen(true);
  };

  const applyRewardToCart = (reward: "bowl" | "crab-rangoon") => {
    if (!customer) {
      toast.info("Please sign in to redeem rewards.");
      return;
    }

    const cost = reward === "bowl" ? 10_000 : 5_000;
    if (customer.points < cost) {
      toast.info(`You need ${cost.toLocaleString()} points for this reward.`);
      return;
    }

    if (reward === "bowl" && rewardClaimed) {
      toast.info("Free bowl reward already applied.");
      return;
    }
    if (reward === "crab-rangoon" && rangoonRewardClaimed) {
      toast.info("Crab Rangoon reward already applied.");
      return;
    }

    const updatedCart = [...cart];

    const findTargetIndex = () => {
      if (reward === "bowl") {
        return updatedCart.findIndex(
          (item) =>
            item.product.category === "combos" &&
            (String(item.product.id).toLowerCase().includes("combo1") ||
              item.product.name.toLowerCase().includes("bowl"))
        );
      }
      // crab rangoons
      return updatedCart.findIndex(
        (item) =>
          String(item.product.id).toLowerCase().includes("rangoon") ||
          item.product.name.toLowerCase().includes("rangoon")
      );
    };

    const idx = findTargetIndex();
    if (idx === -1) {
      toast.info("Add the qualifying item to your cart before redeeming this reward.");
      return;
    }

    // Apply free price to the targeted line
    const target = updatedCart[idx];
    const updatedTarget: CartItem = {
      ...target,
      product: { ...target.product, price: 0 },
      isReward: true,
      rewardType: reward === "bowl" ? "bowl" : "crab-rangoon",
    };
    updatedCart[idx] = updatedTarget;
    setCart(updatedCart);

    if (reward === "bowl") {
      setRewardClaimed(true);
      toast.success("Free bowl reward applied to your cart!");
    } else {
      setRangoonRewardClaimed(true);
      toast.success("Free Crab Rangoons reward applied to your cart!");
    }
    setRewardsOpen(false);
  };

  const handleAddComboToCart = (selections: ComboSelection) => {
    if (!currentComboType) return;

    const baseProduct = comboProductsState[currentComboType];
    if (!baseProduct) {
      console.warn("Unknown combo type selected:", currentComboType);
      return;
    }

    // Calculate price with premium charges
    const actualPrice = calculateComboPrice(baseProduct.price, selections.entrees);

    const comboWithPrice = {
      ...baseProduct,
      price: buildingReward ? 0 : actualPrice,
    };

    // Get sides
    const sidesArray = selections.sides || (selections.side ? [selections.side] : []);

    const newItem: CartItem = {
      product: comboWithPrice,
      quantity: buildingReward ? 1 : selections.quantity,
      comboSelections: {
        side: sidesArray[0] || null, // Keep for backward compatibility
        sides: sidesArray, // Include all sides for Half & Half support
        entrees: selections.entrees
      } as CashierComboSelection,
      isReward: buildingReward,
    };

    addItemToCart(newItem);
    if (buildingReward) {
      setRewardClaimed(true);
      setBuildingReward(false);
      toast.success("Free bowl added to cart!");
    } else {
      toast.success(translateDynamicString("Added to cart!", currentLang));
    }
    setBuildItemOpen(false);
    setPrePopulateData(null); // Clear pre-population data after adding to cart
    setPreSelectedSeasonalItem(null); // Clear seasonal item preselection after adding
  };

  const handleQuickAddProduct = (product: Product, quantity: number) => {
    addItemToCart({ product, quantity });
    toast.success(translateDynamicString("Added to cart!", currentLang));
  };

  const handleQuickAddClose = () => {
    setQuickAddOpen(false);
    setQuickAddCategory(null);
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
    toast.success(translateDynamicString("Bundle added!", currentLang));
    setUpsellOpen(false);
  };

  const handleUpgradeCombo = (comboType: "bowl" | "plate" | "bigger-plate") => {
    if (!itemToReplace) {
      setUpsellOpen(false);
      return;
    }

    const { index, originalItem } = itemToReplace;

    // If upgrading from à la carte, we need to open the BuildItemSheet with pre-populated item
    if (isALaCarteUpsell) {
      // Remove the à la carte item from cart
      setCart(prev => prev.filter((_, i) => i !== index));

      // Pre-populate based on whether it's a side or entree
      const category = originalItem.product.category;
      if (category === "side") {
        setPrePopulateData({ sides: [originalItem.product], entrees: [] });
      } else if (category === "entree") {
        setPrePopulateData({ sides: [], entrees: [originalItem.product] });
      }

      // Set the combo type and open builder with pre-population
      setCurrentComboType(comboType);
      setUpsellOpen(false);
      setBuildItemOpen(true);
    } else {
      // Upgrading from one combo to another - replace the item
      const baseProduct = comboProductsState[comboType];
      if (!baseProduct) return;

      // Keep the original selections if upgrading Bowl → Plate or Plate → Bigger Plate
      const originalSelections = originalItem.comboSelections as any;
      const originalSides = originalSelections?.sides || (originalSelections?.side ? [originalSelections.side] : []);
      const originalEntrees = originalSelections?.entrees || [];

      // Pre-populate with existing selections
      setPrePopulateData({ sides: originalSides, entrees: originalEntrees });

      // Remove the original combo and open BuildItemSheet for the upgraded one
      setCart(prev => prev.filter((_, i) => i !== index));
      setCurrentComboType(comboType);
      setUpsellOpen(false);
      setBuildItemOpen(true);
    }

    // Clear the item to replace
    setItemToReplace(null);
  };

  const handleSkipUpsell = () => {
    setUpsellOpen(false);
    setItemToReplace(null);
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
    setCart(prev => {
      const item = prev[index];
      const next = prev.filter((_, i) => i !== index);
      if (item?.isReward) {
        if (item.rewardType === "bowl") {
          setRewardClaimed(false);
        }
        if (item.rewardType === "crab-rangoon") {
          setRangoonRewardClaimed(false);
        }
      }
      return next;
    });
    toast.success(translateDynamicString("Item removed", currentLang));
  };

  const handleCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const handleCompleteCheckout = async (paymentMethod: string, email?: string, orderType?: "dine-in" | "to-go") => {
    if (processingOrder) {
      toast.info(translateDynamicString("Processing order...", currentLang));
      return;
    }
    setProcessingOrder(true);
      const rewardApplied = rewardClaimed || rangoonRewardClaimed;
      const rewardPointsSpent = (rewardClaimed ? 10_000 : 0) + (rangoonRewardClaimed ? 5_000 : 0);

    const fallbackOrderNumber = Math.floor(100 + Math.random() * 900).toString();
    const tip = 0;

    try {
      // Calculate the total with tax (matching CheckoutSheet calculation)
      // IMPORTANT: Points should ONLY be calculated from subtotal, not including tip
      const subtotal = cart.reduce((sum, item) => {
        const itemPrice = item.product.price * item.quantity;
        if (isNaN(itemPrice)) {
          console.error('NaN price detected for item:', item.product.name, item.product.price);
          return sum; // Skip this item to prevent NaN contamination
        }
        return sum + itemPrice;
      }, 0);
      const tax = subtotal * 0.0825;
      const finalTotal = subtotal + tax;

      const items: any[] = [];
      cart.forEach(item => {
        const isCombo = item.product.category === "combos";
        const quantity = Math.max(1, item.quantity || 1);

        if (isCombo && item.comboSelections) {
          const sides = (item.comboSelections as any).sides ?? ((item.comboSelections as any).side ? [(item.comboSelections as any).side] : []);
          // Determine if this is a half-and-half order (2 different sides for a single-side combo)
          const comboTypeId = Number((String(item.product.id).match(/\d+/)?.[0]) ?? 1);
          // Bowl, Plate, Bigger Plate have num_sides=1, so 2 sides means half-and-half
          const isHalfAndHalf = sides.length === 2 && comboTypeId !== 4; // combo 4 is Family Meal with 2 full sides
          const comboItems = [
            ...sides.map((s: any) => ({
              menu_item_id: Number(String(s.id).replace(/\D/g, "")),
              quantity: 1,
              is_half_portion: isHalfAndHalf
            })),
            ...(item.comboSelections as any).entrees.map((e: any) => ({ menu_item_id: Number(String(e.id).replace(/\D/g, "")), quantity: 1 }))
          ];

          // Push once per combo quantity to keep pricing consistent with backend combo handling
          for (let i = 0; i < quantity; i++) {
              items.push({ combo_type_id: comboTypeId, combo_items: comboItems, is_reward: !!item.isReward });
          }
        } else if (!isCombo) {
          // Only add standalone items for non-combo products
          items.push({
            menu_item_id: Number(String(item.product.id).replace(/\D/g, "")),
            qty: quantity,
            is_reward: !!item.isReward
          });
        } else {
          // Skip combos without proper selections (shouldn't happen but prevents incorrect data)
          console.warn('[KioskFlowManager] Skipping combo without selections:', item.product.name);
        }
      });

      console.log(`[KioskFlowManager] Checkout - Order Type: ${orderType}, Subtotal: $${subtotal.toFixed(2)}, Tax: $${tax.toFixed(2)}, Final Total: $${finalTotal.toFixed(2)}`);
      console.log(`[KioskFlowManager] Checkout - Cart items:`, JSON.stringify(cart, null, 2));
      console.log(`[KioskFlowManager] Checkout - Formatted items:`, JSON.stringify(items, null, 2));
      if (email) {
        console.log(`[KioskFlowManager] Checkout - Will email receipt to ${email}`);
      }

      const payment = paymentMethod === "cash" ? "card" : paymentMethod;
      if (paymentMethod === "cash") {
        console.warn("[KioskFlowManager] Cash payments are not allowed on kiosk; falling back to card.");
      }

      const res = await fetch(`${BASE}/api/kiosk/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items,
          order_type: orderType === "dine-in" ? 1 : 2,
          customer_id: customer?.id,
          total_price: finalTotal,
          tip_amount: tip,
          subtotal_for_points: subtotal,
          receipt_email: email,
          payment_method: payment,
          reward_redeemed: rewardClaimed,
          reward_spent: rewardPointsSpent,
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (errorData?.error === "insufficient_points") {
          toast.error("Not enough points to redeem the reward. Please remove it or use another account.");
          setProcessingOrder(false);
          return;
        }
        throw new Error("order_failed");
      }

      const data = await res.json();
      const newOrderNumber = String(data.order_id ?? fallbackOrderNumber);
      const earned = data.points_earned || Math.round(subtotal * 100 || 0);
      const spent = data.points_spent || rewardPointsSpent;

      setOrderNumber(newOrderNumber);
      setOrderId(data.order_id);
      setPointsEarned(earned);
      setPointsSpent(spent);
      setCheckoutOpen(false);
      setSuccessOpen(true);

      const orderId = data.order_id;

      // Update customer points if logged in
      if (customer && (earned > 0 || spent > 0)) {
        const newPoints = customer.points - spent + earned;
        updatePoints(newPoints);
      }

      console.log(`[KioskFlowManager] Order success! Points earned: ${earned}`);
      // Redirect after timeout: 25 seconds for guests (to allow login), 12 seconds for logged-in users
      const timeoutDuration = customer ? 12000 : 25000;
      startSuccessRedirectTimer(timeoutDuration);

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
      console.error('Checkout failed:', error);
      setOrderNumber(fallbackOrderNumber);
      setCheckoutOpen(false);
      setSuccessOpen(true);
      setPointsSpent(0);

      const timeoutDuration = textToSpeechEnabled ? 12000 : 7000;
      startSuccessRedirectTimer(timeoutDuration);
    }
    finally {
      setProcessingOrder(false);
    }
  };

  const handleStartNewOrder = () => {
    console.log("[KioskFlowManager] User closed success modal - clearing timeouts and resetting for new order");
    // Clear any pending timeouts
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      setRedirectTimeoutId(null);
    }
    if (statusTimeoutId) {
      clearTimeout(statusTimeoutId);
      setStatusTimeoutId(null);
    }
    clearLoginIdleTimeout();
    setLoginEngaged(false);

    setCart([]);
    setShowUpsell(true);
    setShownUpsells(new Set()); // Reset shown upsells for new order
    setSuccessOpen(false);
    setPointsEarned(0);
    setPointsSpent(0);
    setRewardClaimed(false);
    setRangoonRewardClaimed(false);
    setBuildingReward(false);

    // Logout customer after order completion (simulating real kiosk)
    if (customer) {
      logout();
    }

    // Reset language to English when user closes success modal
    localStorage.setItem("kiosk-language", "en");
    setLanguage("en");

    // Reset accessibility settings to defaults
    resetToDefaults();
  };

  const appliedRewardsList = useMemo(() => {
    const list: string[] = [];
    if (rewardClaimed) list.push("bowl");
    if (rangoonRewardClaimed) list.push("crab-rangoon");
    return list;
  }, [rewardClaimed, rangoonRewardClaimed]);

  const rewardLabel = useMemo(() => {
    const labels: string[] = [];
    if (rewardClaimed) labels.push("Free Bowl (10,000 pts)");
    if (rangoonRewardClaimed) labels.push("Free Crab Rangoons (5,000 pts)");
    return labels.join(" + ");
  }, [rewardClaimed, rangoonRewardClaimed]);

  return (
    <div className={`kiosk ${highContrast ? 'high-contrast' : ''} ${colorBlindMode ? 'color-blind' : ''} text-size-${textSize}`}>
      <KioskMenuPage
        cart={cart}
        onSelectCategory={handleSelectCategory}
        onViewCart={handleViewCart}
        onBackToGateway={navigateToGateway}
        onOpenRewards={openRewards}
        appliedRewards={appliedRewardsList}
      />

      {/* Build Item Sheet */}
      {currentComboType && (
        <BuildItemSheet
          key={`build-${currentLang}`}
          open={buildItemOpen}
          onClose={() => {
            setBuildItemOpen(false);
            setPrePopulateData(null); // Clear pre-population when closing
            setBuildingReward(false);
          }}
          comboType={currentComboType}
          onAddToCart={handleAddComboToCart}
          prePopulatedSides={prePopulateData?.sides}
          prePopulatedEntrees={prePopulateData?.entrees}
          rewardPriceOverride={buildingReward ? 0 : undefined}
        />
      )}

      {quickAddCategory && (
        <QuickAddSheet
          open={quickAddOpen}
          onClose={() => {
            handleQuickAddClose();
            setPreSelectedSeasonalItem(null); // Clear preselection when closing
          }}
          title={quickAddDescriptions[quickAddCategory].title}
          subtitle={quickAddDescriptions[quickAddCategory].subtitle}
          products={quickAddProducts[quickAddCategory]}
          loading={menuItemsLoading}
          onSelectProduct={(product, quantity) => {
            handleQuickAddProduct(product, quantity);
            setPreSelectedSeasonalItem(null); // Clear preselection after adding
          }}
          preSelectedProduct={preSelectedSeasonalItem}
        />
      )}

      <RewardsSheet
        open={rewardsOpen}
        onClose={() => setRewardsOpen(false)}
        currentPoints={customer?.points ?? 0}
        onRedeem={applyRewardToCart}
        appliedRewards={appliedRewardsList as ("bowl" | "crab-rangoon")[]}
      />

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
        key={`upsell-${currentLang}`}
        open={upsellOpen}
        onUpgrade={handleUpgradeCombo}
        onSkip={handleSkipUpsell}
        upgradeOptions={currentUpgradeOptions}
        isALaCarte={isALaCarteUpsell}
      />

      {/* Checkout Sheet */}
      <CheckoutSheet
        key={`checkout-${checkoutOpen}`}
        open={checkoutOpen}
        onClose={() => {
          setCheckoutOpen(false);
          setCartOpen(true);
        }}
        cart={cart}
        processing={processingOrder}
        onComplete={handleCompleteCheckout}
        rewardApplied={rewardClaimed || rangoonRewardClaimed}
        rewardLabel={rewardLabel}
      />

      {/* Success Sheet */}
      <SuccessSheet
        key={`success-${currentLang}`}
        open={successOpen}
        onClose={handleStartNewOrder}
        orderNumber={orderNumber}
        orderId={orderId}
        estimatedTime={15}
        customerName={customer?.full_name.split(" ")[0]}
        pointsEarned={pointsEarned}
        pointsSpent={pointsSpent}
        onLoginActivity={handleSuccessLoginActivity}
        onLoginFlowComplete={handleLoginFlowComplete}
        onFinish={handleSuccessRedirect}
      />

      {/* Inactivity Modal */}
      <InactivityModal
        open={showInactivityModal}
        onInteract={handleInactivityInteract}
        onTimeout={handleInactivityTimeout}
      />
    </div>
  );
}
