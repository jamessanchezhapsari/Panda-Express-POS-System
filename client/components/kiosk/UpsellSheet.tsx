import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useEffect, useRef } from "react";
import KitchenDisplay from "../kitchen/OrderQueue";

const dynamicTranslations: Record<string, Record<string, string>> = {
  "Special Offer": { es: "Oferta Especial", fr: "Offre Spéciale", zh: "特别优惠" },
  "Add a drink and appetizer combo to complete your meal and save money": { es: "Agregue una bebida y un combo de aperitivo para completar su comida y ahorrar dinero", fr: "Ajoutez une boisson et un combo d'entrée pour compléter votre repas et économiser de l'argent", zh: "添加饮料和开胃菜组合来完成您的餐点并节省金钱" },
  "Complete Your Meal?": { es: "¿Completar Su Comida?", fr: "Compléter Votre Repas?", zh: "完成您的餐点？" },
  "Drink & Appetizer Combo": { es: "Combo de Bebida y Aperitivo", fr: "Combo Boisson et Entrée", zh: "饮料和开胃菜组合" },
  "1 Fountain Drink (any size)": { es: "1 Bebida de Fuente (cualquier tamaño)", fr: "1 Boisson Fontaine (n'importe quelle taille)", zh: "1杯喷泉饮料（任何尺寸）" },
  "2 Chicken Egg Rolls": { es: "2 Rollos de Huevo de Pollo", fr: "2 Rouleaux d'Œuf au Poulet", zh: "2个鸡蛋卷" },
  "3 Cream Cheese Rangoons": { es: "3 Rangones de Queso Crema", fr: "3 Rangoons au Fromage à la Crème", zh: "3个奶油芝士杏仁饼" },
  "Regular Price: $8.50": { es: "Precio Regular: $8.50", fr: "Prix Régulier: 8,50 $", zh: "常规价格：$8.50" },
  "Bundle Price": { es: "Precio del Combo", fr: "Prix du Combo", zh: "套餐价格" },
  "Save": { es: "Ahorrar", fr: "Économiser", zh: "节省" },
  "Add to Order": { es: "Agregar al Pedido", fr: "Ajouter à la Commande", zh: "添加到订单" },
  "No Thanks": { es: "No Gracias", fr: "Non Merci", zh: "不用了" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface UpsellSheetProps {
  open: boolean;
  onAddBundle: () => void;
  onSkip: () => void;
}

export function UpsellSheet({ open, onAddBundle, onSkip }: UpsellSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  
  // Track click state for TTS double-click behavior
  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  
  const sheetClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  // Announce when sheet opens
  useEffect(() => {
    if (open && textToSpeechEnabled) {
      const announcement = `${translateDynamicString("Complete Your Meal?", currentLang)} ${translateDynamicString("Drink & Appetizer Combo", currentLang)} ${translateDynamicString("Bundle Price", currentLang)} $6.99. ${translateDynamicString("Save", currentLang)} $1.51`;
      speak(announcement, true, currentLang);
    }
  }, [open, textToSpeechEnabled, speak, currentLang]);

  // TTS-aware wrapper for Add to Order button
  const handleAddBundleWithTTS = () => {
    if (!textToSpeechEnabled) {
      onAddBundle();
      return;
    }

    const itemKey = 'add-bundle-button';
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      const announcement = `${translateDynamicString("Add to Order", currentLang)}. $6.99`;
      speak(announcement, true, currentLang);
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      onAddBundle();
    }
  };

  // TTS-aware wrapper for No Thanks button
  const handleSkipWithTTS = () => {
    if (!textToSpeechEnabled) {
      onSkip();
      return;
    }

    const itemKey = 'skip-button';
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      const announcement = translateDynamicString("No Thanks", currentLang);
      speak(announcement, true, currentLang);
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      onSkip();
    }
  };
  
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onSkip()}>
      <SheetContent side="right" className={`${sheetClasses} w-full sm:max-w-3xl p-0 flex flex-col overflow-y-auto`} style={{ maxHeight: '100vh' }}>
        <SheetTitle className="sr-only">{translateDynamicString("Special Offer", currentLang)}</SheetTitle>
        <SheetDescription className="sr-only">
          {translateDynamicString("Add a drink and appetizer combo to complete your meal and save money", currentLang)}
        </SheetDescription>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl w-full">
            <h2 className="text-center mb-8">{translateDynamicString("Complete Your Meal?", currentLang)}</h2>
            
            <Card className="overflow-hidden border-2">
              <div className="grid md:grid-cols-2">
                {/* Images */}
                <div className="grid grid-cols-2 grid-rows-2 gap-2 p-4 bg-muted max-h-[780px]">
                    <div className="rounded-lg flex items-center justify-center overflow-hidden">
                      <ImageWithFallback
                        src="https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172"
                        alt="Fountain Drink"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="rounded-lg flex items-center justify-center overflow-hidden">
                      <ImageWithFallback
                        src="https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
                        alt="Egg Roll"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  <div className="col-span-2 flex items-center justify-center rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="https://olo-images-live.imgix.net/fe/fef7db209d7d41e6ae065af16afa1577.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=f14d518edf4e7ee0fd22b4d3cddc59b8"
                      alt="Cream Cheese Rangoon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="p-8 flex flex-col">
                  <Badge className="w-fit mb-4 bg-destructive text-destructive-foreground">
                    {translateDynamicString("Special Offer", currentLang)}
                  </Badge>
                  
                  <h3 className="mb-4">{translateDynamicString("Drink & Appetizer Combo", currentLang)}</h3>
                  
                  <div className="space-y-3 mb-6 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span>{translateDynamicString("1 Fountain Drink (any size)", currentLang)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span>{translateDynamicString("2 Chicken Egg Rolls", currentLang)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span>{translateDynamicString("3 Cream Cheese Rangoons", currentLang)}</span>
                    </div>
                  </div>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground line-through">{translateDynamicString("Regular Price: $8.50", currentLang)}</span>
                    </div>
                    <div className="flex items-center justify-between text-3xl">
                      <span>{translateDynamicString("Bundle Price", currentLang)}</span>
                      <span className="text-destructive">$6.99</span>
                    </div>
                    <p className="text-green-600 text-center">{translateDynamicString("Save", currentLang)} $1.51!</p>
                  </div>

                  <div className="space-y-3">
                    <Button 
                      size="lg"
                      className="w-full h-14 text-lg"
                      onClick={handleAddBundleWithTTS}
                    >
                      {translateDynamicString("Add to Order", currentLang)} • $6.99
                    </Button>
                    <Button 
                      variant="ghost"
                      size="lg"
                      className="w-full h-14 text-lg"
                      onClick={handleSkipWithTTS}
                    >
                      {translateDynamicString("No Thanks", currentLang)}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

