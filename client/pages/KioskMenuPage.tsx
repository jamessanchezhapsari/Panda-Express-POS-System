/**
 * @fileoverview Kiosk menu selection page component.
 * Displays combo options and category tiles for self-service ordering.
 * @module pages/KioskMenuPage
 */

import { KioskHeader } from "@/components/kiosk/KioskHeader";
import { CategoryTile } from "@/components/kiosk/CategoryTile";
import { CartButton } from "@/components/kiosk/CartButton";
import { GetHelpModal } from "@/components/kiosk/GetHelpModal";
import { CartItem } from "../types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCustomer } from "../contexts/CustomerContext";
import { useAccessibility } from "../contexts/AccessibilityContext";
import { useTextToSpeech } from "../contexts/TextToSpeechContext";
import { useTTSButton } from "../hooks/useTTSButton";
import { SkipLink } from "@/components/ui/SkipLink";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { translatePage, getTranslatedText, getCachedTranslation } from "@/utils/translate";
import { HelpCircle } from "lucide-react";

/**
 * Props for the KioskMenuPage component.
 * @interface KioskMenuPageProps
 */
interface KioskMenuPageProps {
  /** Current cart contents for displaying the item count. */
  cart: CartItem[];
  /** Handler invoked when a menu category is chosen. */
  onSelectCategory: (category: string) => void;
  /** Opens the cart sheet for review. */
  onViewCart: () => void;
  /** Returns the user to the gateway selection screen. */
  onBackToGateway: () => void;
  onOpenRewards: () => void;
  appliedRewards: string[];
}

/**
 * Image URLs for known combo types.
 * Used as fallback when combo API doesn't provide an image.
 * @constant
 */
const comboImageMap: Record<string, string> = {
  bowl: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
  plate: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
  "bigger-plate": "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
  "family-meal": "https://olo-images-live.imgix.net/9e/9edbbda5f34b4658a72a72e47cbc5137.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=39bd15bddc7d4d03087e50b409c042ce",
};

/**
 * Kiosk menu page component for self-service ordering.
 * Displays:
 * - Combo meal options (Bowl, Plate, Bigger Plate)
 * - Category tiles for sides, appetizers, drinks, and a la carte entrees
 * - Floating cart button with item count
 * - Help modal for customer assistance
 *
 * Supports multi-language translation and text-to-speech accessibility.
 *
 * @param {KioskMenuPageProps} props - Component props.
 * @returns {JSX.Element} The kiosk menu page.
 */
export function KioskMenuPage({
  cart,
  onSelectCategory,
  onViewCart,
  onBackToGateway,
  onOpenRewards,
  appliedRewards,
}: KioskMenuPageProps) {
  const [prices, setPrices] = useState<Record<string, string>>({
    bowl: "$8.50+",
    plate: "$10.10+",
    "bigger-plate": "$11.70+",
    "family-meal": "$38.00+",
    sides: "$4.40+",
    appetizers: "$2.00+",
    drinks: "$2.50+",
    entrees: "$9.20+",
  });

  const [comboCards, setComboCards] = useState<Array<any>>([]);
  const [categoryCards, setCategoryCards] = useState<Array<any>>([]);
  const { currentLang } = useLanguage();

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        // Fetch all menu items to discover categories and min prices
        const menuRes = await authFetch(API_ENDPOINTS.MENU.ALL, { credentials: "include" });
        const menuItems: any[] = menuRes.ok ? await menuRes.json().catch(() => []) : [];

        // Group by category (menu item categories are singular: 'side', 'entree', etc.)
        const byCategory: Record<string, any[]> = {};
        menuItems.forEach((mi) => {
          const cat = String(mi.category || "").toLowerCase();
          if (!cat) return;
          if (!byCategory[cat]) byCategory[cat] = [];
          byCategory[cat].push(mi);
        });

        const minPrice = (arr: any[]) => {
          if (!arr || arr.length === 0) return NaN;
          const vals = arr.map((p) => parseFloat(String(p.price))).filter((n) => !isNaN(n));
          return vals.length ? Math.min(...vals) : NaN;
        };

        // Map menu categories to quick-add category ids expected by the flow manager
        const mapCategoryId = (menuCat: string) => {
          switch (menuCat) {
            case "side":
              return "sides";
            case "entree":
              return "entrees";
            case "appetizer":
              return "appetizers";
            case "drink":
              return "drinks";
            case "family":
              return "family-meal";
            default:
              return menuCat;
          }
        };

        const rawCategoryList: Array<any> = Object.keys(byCategory).map((menuCat) => {
          const tileId = mapCategoryId(menuCat);
          const min = minPrice(byCategory[menuCat]);
          const priceLabel = !isNaN(min) ? `$${min.toFixed(2)}+` : undefined;
          const displayNames: Record<string, { name: string; desc: string; image: string }> = {
            sides: { name: "Sides", desc: "Fried Rice, Chow Mein & More", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png" },
            entrees: { name: "À La Carte Entrees", desc: "Individual Entrees", image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png" },
            appetizers: { name: "Appetizers", desc: "Egg Rolls & Rangoons", image: "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160" },
            drinks: { name: "Drinks", desc: "Fountain Drinks & Water", image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172" },
          };

          const display = displayNames[tileId] ?? { name: tileId, desc: "", image: "" };
          return {
            id: tileId,
            name: display.name,
            description: display.desc,
            image: display.image,
            price: priceLabel,
          };
        });

        const categoryList = rawCategoryList.filter((category) => category.id !== "family-meal");

        // Fetch combo types and build combo cards
        const comboRes = await authFetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" });
        const comboTypes: any[] = comboRes.ok ? await comboRes.json().catch(() => []) : [];

        const combos = comboTypes
          .filter(
            (ct) =>
              (Number(ct.num_sides) || 0) > 0 ||
              (Number(ct.num_entrees) || 0) > 0,
          )
          .map((ct) => {
            const key = String(ct.name || "").toLowerCase().replace(/ /g, "-");
            const price = !isNaN(parseFloat(String(ct.base_price)))
              ? `$${parseFloat(String(ct.base_price)).toFixed(2)}+`
              : undefined;
            return {
              id: key,
              name: ct.name,
              description: `${ct.num_sides || 0} Side & ${ct.num_entrees || 0} Entree`,
              image: comboImageMap[key] ?? "",
              price,
            };
          });

        // Deduplicate category cards that conflict with combo IDs (avoid duplicate tiles)
        const comboIds = new Set<string>(combos.map((c) => String(c.id)));
        const filteredCategoryList = categoryList.filter((c) => !comboIds.has(String(c.id)));

        if (mounted) {
          setComboCards(combos);
          setCategoryCards(filteredCategoryList);

          // Update price map for any computed prices (use filtered categories)
          setPrices((prev) => {
            const next = { ...prev };
            filteredCategoryList.forEach((c) => {
              if (c.price) next[c.id] = c.price;
            });
            combos.forEach((c) => {
              if (c.price) next[c.id] = c.price;
            });
            return next;
          });
        }
      } catch (error) {
        console.error("Failed to load kiosk home data:", error);
      }
    };

    loadData();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-run translations whenever category tiles render in a non-English language
  useEffect(() => {
    if (currentLang === "en") return;
    translatePage(currentLang);
  }, [currentLang, comboCards.length, categoryCards.length]);

  const translateComboName = useCallback((name: string) => {
    if (currentLang === "en") return name;
    const map: Record<string, Record<string, string>> = {
      "bowl": { es: "Tazón", fr: "Bol", zh: "碗" },
      "plate": { es: "Plato", fr: "Assiette", zh: "盘" },
      "bigger plate": { es: "Plato Grande", fr: "Grande Assiette", zh: "大盘" },
      "family meal": { es: "Comida Familiar", fr: "Repas Familial", zh: "家庭套餐" },
    };
    const key = name.toLowerCase();
    return map[key]?.[currentLang] || name;
  }, [currentLang]);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const { customer } = useCustomer();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();

  // Get Help modal state
  const [showGetHelpModal, setShowGetHelpModal] = useState(false);

  // Track click state for TTS double-click behavior
  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Speak welcome message when TTS is enabled
  useEffect(() => {
    if (textToSpeechEnabled && customer) {
      const firstName = customer.full_name.split(" ")[0];
      // Translate the entire welcome message dynamically
      Promise.all([
        getTranslatedText(`Welcome, ${firstName}!`, currentLang),
        getTranslatedText(`You have ${customer.points} points earned.`, currentLang),
        getTranslatedText("What would you like today?", currentLang)
      ]).then(([welcome, points, question]) => {
        speak(`${welcome} ${points} ${question}`, true, currentLang);
      });
    } else if (textToSpeechEnabled && !customer) {
      const welcomeMessage = getCachedTranslation("What would you like today?", currentLang);
      speak(welcomeMessage, true, currentLang);
    }
  }, [textToSpeechEnabled, customer, speak, currentLang]);

  // Create stable handler callback with TTS double-click support
  const handleCategoryClick = useCallback((id: string, name: string, description: string) => {
    // If TTS is disabled, perform action immediately
    if (!textToSpeechEnabled) {
      onSelectCategory(id);
      return;
    }

    // TTS is enabled: implement double-click behavior
    const currentCount = clickCountRef.current[id] || 0;
    clickCountRef.current[id] = currentCount + 1;

    if (clickCountRef.current[id] === 1) {
      // First click: read the content (translate first)
      Promise.all([
        getTranslatedText(name, currentLang),
        getTranslatedText(description, currentLang)
      ]).then(([translatedName, translatedDesc]) => {
        speak(`${translatedName}. ${translatedDesc}`, true, currentLang);
      });

      // Clear any existing timeout for this item
      if (clickTimeoutRef.current[id]) {
        clearTimeout(clickTimeoutRef.current[id]);
      }

      // Set timeout to reset click count
      clickTimeoutRef.current[id] = setTimeout(() => {
        clickCountRef.current[id] = 0;
      }, 500);
    } else if (clickCountRef.current[id] === 2) {
      // Second click: perform the action
      if (clickTimeoutRef.current[id]) {
        clearTimeout(clickTimeoutRef.current[id]);
      }
      clickCountRef.current[id] = 0;
      onSelectCategory(id);
    }
  }, [onSelectCategory, textToSpeechEnabled, speak, currentLang]);

  return (
    <div className={`kiosk h-screen flex flex-col bg-background
      ${highContrast ? 'high-contrast' : ''}
      ${colorBlindMode ? 'color-blind' : ''}
      text-size-${textSize}`}>
      {/* Skip link for keyboard users */}
      <SkipLink targetId="main-menu-content">Skip to menu</SkipLink>

      <KioskHeader
        onHome={onBackToGateway}
        showHomeButton
        hasCart={cart.length > 0}
      />

      {customer && (
        <div className="bg-gradient-to-r from-red-50 to-red-100 border-b-2 border-red-300 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-red-700" data-i18n>Welcome, {customer.full_name.split(" ")[0]}!</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-lg px-4 py-2 shadow-md">
                <p className="text-xs text-gray-600" data-i18n>Earned Points</p>
                <p className="text-2xl font-bold text-red-700">{customer.points}</p>
              </div>
              <button
                className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg shadow transition-colors"
                onClick={onOpenRewards}
              >
                Rewards
              </button>
              {appliedRewards.length > 0 && (
                <div className="bg-green-600 text-white font-semibold px-4 py-2 rounded-lg shadow">
                  Rewards applied
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1">
        <main id="main-menu-content" className="p-4 pb-24" tabIndex={-1} aria-label="Menu categories">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-center mb-6 text-2xl" data-i18n>What would you like today?</h1>

            <div
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
              role="list"
              aria-label="Available menu categories"
            >
              {comboCards.map((c) => (
                <div key={`combo-${c.id}`} role="listitem">
                  <CategoryTile
                    name={translateComboName(c.name)}
                    description={`${c.description} • ${prices[c.id] ?? c.price ?? ""}`}
                    image={c.image}
                    onClick={() => handleCategoryClick(c.id, c.name, c.description)}
                  />
                </div>
              ))}

              {categoryCards.map((category) => (
                <div key={`cat-${category.id}`} role="listitem">
                  <CategoryTile
                    name={category.name}
                    description={`${category.description}${category.price ? ` • ${prices[category.id] ?? category.price}` : ""}`}
                    image={category.image}
                    onClick={() => handleCategoryClick(category.id, category.name, category.description)}
                  />
                </div>
              ))}
            </div>
          </div>
        </main>
      </ScrollArea>

      <CartButton
        itemCount={itemCount}
        total={total}
        onClick={onViewCart}
      />

      <button
        className={`get-help-button ${itemCount > 0 ? 'with-cart' : ''}`}
        onClick={() => {
          if (!textToSpeechEnabled) {
            setShowGetHelpModal(true);
            return;
          }
          const id = "get-help-btn";
          const currentCount = clickCountRef.current[id] || 0;
          clickCountRef.current[id] = currentCount + 1;
          if (clickCountRef.current[id] === 1) {
            getTranslatedText("Need Help? Double tap to call for assistance.", currentLang).then((text) => {
              speak(text, true, currentLang);
            });
            if (clickTimeoutRef.current[id]) {
              clearTimeout(clickTimeoutRef.current[id]);
            }
            clickTimeoutRef.current[id] = setTimeout(() => {
              clickCountRef.current[id] = 0;
            }, 500);
          } else if (clickCountRef.current[id] === 2) {
            if (clickTimeoutRef.current[id]) {
              clearTimeout(clickTimeoutRef.current[id]);
            }
            clickCountRef.current[id] = 0;
            setShowGetHelpModal(true);
          }
        }}
        aria-label="Need Help?"
      >
        <HelpCircle />
        <span data-i18n>Need Help?</span>
      </button>

      <GetHelpModal
        isOpen={showGetHelpModal}
        onClose={() => setShowGetHelpModal(false)}
        onResetToIdle={onBackToGateway}
      />
    </div>
  );
}
