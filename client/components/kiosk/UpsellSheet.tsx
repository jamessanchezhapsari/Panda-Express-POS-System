/**
 * @fileoverview Upsell sheet for suggesting order upgrades and add-ons.
 * Displays combo upgrades and bundle deals during kiosk checkout.
 * @module components/kiosk/UpsellSheet
 */

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { ImageWithFallback } from "../ui/image-with-fallback";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useEffect, useRef } from "react";
import KitchenDisplay from "../kitchen/OrderQueue";

/** Translation strings for upsell UI elements. */
const dynamicTranslations: Record<string, Record<string, string>> = {
  "Special Offer": { es: "Oferta Especial", fr: "Offre Spéciale", zh: "特别优惠" },
  "Add a drink and appetizer combo to complete your meal and save money": { es: "Agregue una bebida y un combo de aperitivo para completar su comida y ahorrar dinero", fr: "Ajoutez une boisson et un combo d'entrée pour compléter votre repas et économiser de l'argent", zh: "添加饮料和开胃菜组合来完成您的餐点并节省金钱" },
  "Complete Your Meal?": { es: "¿Completar Su Comida?", fr: "Compléter Votre Repas?", zh: "完成您的餐点？" },
  "Upgrade Your Order?": { es: "¿Mejorar Su Pedido?", fr: "Améliorer Votre Commande?", zh: "升级您的订单？" },
  "Want More Food?": { es: "¿Quiere Más Comida?", fr: "Voulez Plus de Nourriture?", zh: "想要更多食物？" },
  "Drink & Appetizer Combo": { es: "Combo de Bebida y Aperitivo", fr: "Combo Boisson et Entrée", zh: "饮料和开胃菜组合" },
  "Bowl": { es: "Tazón", fr: "Bol", zh: "碗" },
  "Plate": { es: "Plato", fr: "Assiette", zh: "餐盘" },
  "Bigger Plate": { es: "Plato Grande", fr: "Grande Assiette", zh: "大份餐盘" },
  "1 Side & 2 Entrees": { es: "1 Acompañamiento y 2 Platos Principales", fr: "1 Accompagnement et 2 Plats Principaux", zh: "1个配菜和2个主菜" },
  "1 Side & 3 Entrees": { es: "1 Acompañamiento y 3 Platos Principales", fr: "1 Accompagnement et 3 Plats Principaux", zh: "1个配菜和3个主菜" },
  "1 Fountain Drink (any size)": { es: "1 Bebida de Fuente (cualquier tamaño)", fr: "1 Boisson Fontaine (n'importe quelle taille)", zh: "1杯喷泉饮料（任何尺寸）" },
  "2 Chicken Egg Rolls": { es: "2 Rollos de Huevo de Pollo", fr: "2 Rouleaux d'Œuf au Poulet", zh: "2个鸡蛋卷" },
  "3 Cream Cheese Rangoons": { es: "3 Rangones de Queso Crema", fr: "3 Rangoons au Fromage à la Crème", zh: "3个奶油芝士杏仁饼" },
  "Regular Price: $8.50": { es: "Precio Regular: $8.50", fr: "Prix Régulier: 8,50 $", zh: "常规价格：$8.50" },
  "Bundle Price": { es: "Precio del Combo", fr: "Prix du Combo", zh: "套餐价格" },
  "Save": { es: "Ahorrar", fr: "Économiser", zh: "节省" },
  "Add to Order": { es: "Agregar al Pedido", fr: "Ajouter à la Commande", zh: "添加到订单" },
  "No Thanks": { es: "No Gracias", fr: "Non Merci", zh: "不用了" },
  "Upgrade to": { es: "Actualizar a", fr: "Passer à", zh: "升级到" },
  "for just": { es: "por solo", fr: "pour seulement", zh: "只需" },
  "more": { es: "más", fr: "de plus", zh: "更多" },
  "Get a combo meal!": { es: "¡Consigue una comida combinada!", fr: "Obtenez un repas combo!", zh: "获得套餐！" },
  "Choose your combo": { es: "Elige tu combo", fr: "Choisissez votre combo", zh: "选择您的套餐" },
  "Side": { es: "Acompañamiento", fr: "Accompagnement", zh: "配菜" },
  "Sides": { es: "Acompañamientos", fr: "Accompagnements", zh: "配菜" },
  "Entree": { es: "Plato Principal", fr: "Plat Principal", zh: "主菜" },
  "Entrees": { es: "Platos Principales", fr: "Plats Principaux", zh: "主菜" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

export interface UpgradeOption {
  comboType: "bowl" | "plate" | "bigger-plate";
  name: string;
  description: string;
  price: number;
  image: string;
  priceDifference: number;
}

interface UpsellSheetProps {
  open: boolean;
  onUpgrade: (comboType: "bowl" | "plate" | "bigger-plate") => void;
  onSkip: () => void;
  upgradeOptions: UpgradeOption[];
  isALaCarte?: boolean;
}

export function UpsellSheet({ open, onUpgrade, onSkip, upgradeOptions, isALaCarte = false }: UpsellSheetProps) {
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
    if (open && textToSpeechEnabled && upgradeOptions.length > 0) {
      const firstOption = upgradeOptions[0];
      const firstName = translateDynamicString(firstOption.name, currentLang);
      const title = isALaCarte ? "Want More Food?" : "Upgrade Your Order?";
      const announcement = `${translateDynamicString(title, currentLang)} ${translateDynamicString("Upgrade to", currentLang)} ${firstName} ${translateDynamicString("for just", currentLang)} $${firstOption.priceDifference.toFixed(2)} ${translateDynamicString("more", currentLang)}`;
      speak(announcement, true, currentLang);
    }
  }, [open, textToSpeechEnabled, speak, currentLang, upgradeOptions, isALaCarte]);

/**
 * TTS-aware upgrade handler for upsell buttons.
 * Announces the upgrade and price when screen reader mode is enabled.
 *
 * @param {"bowl"|"plate"|"bigger-plate"} comboType - Target combo type to upgrade to.
 * @param {number} price - Additional price for the upgrade.
 * @param {string} label - Localized combo label for announcements.
 */
const handleUpgradeWithTTS = (comboType: "bowl" | "plate" | "bigger-plate", price: number, label: string) => {
    if (!textToSpeechEnabled) {
      onUpgrade(comboType);
      return;
    }

    const itemKey = `upgrade-${comboType}`;
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      const announcement = `${translateDynamicString("Upgrade to", currentLang)} ${label}. +$${price.toFixed(2)}`;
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
      onUpgrade(comboType);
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

  const title = isALaCarte ? "Want More Food?" : "Upgrade Your Order?";
  const subtitle = isALaCarte ? "Get a combo meal!" : "Upgrade to";

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onSkip()}>
      <SheetContent side="right" className={`${sheetClasses} w-full sm:max-w-3xl p-0 flex flex-col overflow-y-auto`} style={{ maxHeight: '100vh' }}>
        <SheetTitle className="sr-only">{translateDynamicString("Special Offer", currentLang)}</SheetTitle>
        <SheetDescription className="sr-only">
          {translateDynamicString(subtitle, currentLang)}
        </SheetDescription>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl w-full">
            <h2 className="text-center mb-4">{translateDynamicString(title, currentLang)}</h2>
            {isALaCarte && (
              <p className="text-center text-lg mb-8 text-muted-foreground">
                {translateDynamicString("Choose your combo", currentLang)}
              </p>
            )}

            <div className="space-y-4">
              {upgradeOptions.map((option) => {
                const localizedName = translateDynamicString(option.name, currentLang);
                const localizedDesc = translateDynamicString(option.description, currentLang);
                return (
                <Card key={option.comboType} className="overflow-hidden border-2 hover:border-primary transition-colors">
                  <div className="grid md:grid-cols-[300px_1fr]">
                    {/* Image */}
                    <div className="bg-muted p-4 flex items-center justify-center">
                      <ImageWithFallback
                        src={option.image}
                        alt={option.name}
                        className="w-full h-full object-contain max-h-[200px]"
                      />
                    </div>

                    {/* Details */}
                    <div className="p-6 flex flex-col justify-between">
                      <div>
                        <Badge className="w-fit mb-2 bg-destructive text-destructive-foreground">
                          {translateDynamicString("Special Offer", currentLang)}
                        </Badge>

                        <h3 className="text-2xl mb-2">{localizedName}</h3>
                        <p className="text-muted-foreground mb-4">{localizedDesc}</p>
                      </div>

                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex-1 min-w-[140px]">
                          <div className="text-sm text-muted-foreground">
                            {translateDynamicString("for just", currentLang)}
                          </div>
                          <div className="text-3xl font-bold text-primary">
                            +${option.priceDifference.toFixed(2)}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {translateDynamicString("more", currentLang)}
                          </div>
                        </div>
                        <Button
                          size="lg"
                          className="h-16 px-8 text-lg font-semibold shadow-md hover:shadow-lg active:scale-95 transition-all"
                          onClick={() => handleUpgradeWithTTS(option.comboType, option.priceDifference, localizedName)}
                        >
                          {translateDynamicString("Upgrade to", currentLang)} {localizedName}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
              })}
            </div>

            <div className="mt-8 border-t-2 pt-6">
              <Button
                variant="outline"
                size="lg"
                className="w-full h-16 text-xl font-semibold border-2 hover:bg-muted shadow-md hover:shadow-lg active:scale-95 transition-all"
                onClick={handleSkipWithTTS}
              >
                {translateDynamicString("No Thanks", currentLang)}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
