import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { ItemCard } from "./ItemCard";
import { QuantityStepper } from "./QuantityStepper";
import { Product } from "@/components/ProductCard";
import { isPremiumMenuItem } from "@/data/kioskItems";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import { useTextToSpeech } from "@/contexts/TextToSpeechContext";
import { translatePage, getTranslatedText } from "@/utils/translate";

const textMap: Record<string, Record<string, string>> = {
  "Tap an item to select it, then choose quantity": {
    es: "Toca un artículo para seleccionarlo, luego elige la cantidad",
    fr: "Touchez un article pour le sélectionner, puis choisissez la quantité",
    zh: "点击商品选择，然后选择数量",
  },
  "Quantity": {
    es: "Cantidad",
    fr: "Quantité",
    zh: "数量",
  },
  "Add to Cart": {
    es: "Agregar al carrito",
    fr: "Ajouter au panier",
    zh: "加入购物车",
  },
  Close: { es: "Cerrar", fr: "Fermer", zh: "关闭" },
  Cancel: { es: "Cancelar", fr: "Annuler", zh: "取消" },
};

function translate(text: string, lang: string) {
  if (lang === "en") return text;
  return textMap[text]?.[lang] || text;
}

interface QuickAddSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  products: Product[];
  loading?: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product, quantity: number) => void;
}

export function QuickAddSheet({
  open,
  title,
  subtitle,
  products,
  loading = false,
  onClose,
  onSelectProduct,
}: QuickAddSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();

  // Track selected product and quantity
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Track click state for TTS double-click behavior
  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  const accessibilityClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  useEffect(() => {
    if (open && textToSpeechEnabled) {
      Promise.all([
        getTranslatedText(title, currentLang),
        subtitle ? getTranslatedText(subtitle, currentLang) : Promise.resolve("")
      ]).then(([translatedTitle, translatedSubtitle]) => {
        speak(`${translatedTitle}. ${translatedSubtitle || ""}`, true, currentLang);
      });
    }
  }, [open, textToSpeechEnabled, title, subtitle, speak, currentLang]);

  // Handle product selection with TTS double-click support
  const handleProductClick = (product: Product) => {
    // If TTS is disabled, select item immediately
    if (!textToSpeechEnabled) {
      setSelectedProduct(product);
      setQuantity(1); // Reset quantity when selecting a new item
      return;
    }

    // TTS is enabled: implement double-click behavior
    const itemKey = `product-${product.id}`;
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      if (currentLang === "en") {
        speak(product.name, true, currentLang);
      } else {
        getTranslatedText(product.name, currentLang).then(translatedName => {
          console.log(`[QuickAddSheet] Speaking product: "${product.name}" -> "${translatedName}" in ${currentLang}`);
          speak(translatedName, true, currentLang);
        });
      }

      // Clear any existing timeout for this item
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }

      // Set timeout to reset click count
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      // Second click: select the item
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      setSelectedProduct(product);
      setQuantity(1); // Reset quantity when selecting a new item
    }
  };

  // Handle adding selected product to cart
  const handleAddToCart = () => {
    if (selectedProduct) {
      onSelectProduct(selectedProduct, quantity);
      setSelectedProduct(null);
      setQuantity(1);
    }
  };

  // Reset state when sheet closes
  useEffect(() => {
    if (!open) {
      setSelectedProduct(null);
      setQuantity(1);
    }
  }, [open]);

  useEffect(() => {
    if (!open || loading || currentLang === "en") return;
    try {
      translatePage(currentLang);
    } catch (err) {
      console.error("Error running translatePage in QuickAddSheet:", err);
    }
  }, [open, loading, currentLang, products]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent
        className={`${accessibilityClasses} p-0 flex flex-col gap-0 overflow-hidden [&>button]:hidden min-h-0 max-h-[90vh]`}
        style={{ width: '85vw', maxWidth: '1150px', maxHeight: 'min(90vh,1200px)', height: 'auto' }}
      >
        <DialogHeader className="border-b p-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="text-lg" data-i18n>{title}</DialogTitle>
          </div>
          {subtitle && (
            <DialogDescription className="text-muted-foreground text-sm" data-i18n>
              {subtitle}
            </DialogDescription>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            {translate("Tap an item to select it, then choose quantity", currentLang)}
          </p>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto w-full">
          <div className="p-3">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8102E] mx-auto mb-2"></div>
                  <p className="text-sm text-muted-foreground">Loading menu items...</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                {products.map((product) => {
                  return (
                    <ItemCard
                      key={product.id}
                      name={product.name}
                      image={product.image}
                      displayName={product.name}
                      price={Number((product as any).price ?? NaN)}
                      premium={isPremiumMenuItem(product)}
                      selected={selectedProduct?.id === product.id}
                      onClick={() => handleProductClick(product)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t p-2 bg-card shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.1)] flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-10 px-4 text-sm"
            onClick={onClose}
          >
            {translate("Close", currentLang)}
          </Button>

          {selectedProduct && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{translate("Quantity", currentLang)}:</span>
                <QuantityStepper value={quantity} onChange={setQuantity} min={1} max={10} />
              </div>
              <Button
                size="sm"
                className="h-10 px-6 text-sm shadow-lg bg-gradient-to-r from-[#C8102E] to-[#A00E25] hover:from-[#A00E25] hover:to-[#C8102E] text-white"
                onClick={handleAddToCart}
              >
                {translate("Add to Cart", currentLang)}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
