/**
 * @fileoverview Shopping cart sheet for kiosk ordering.
 * Displays cart items with quantity controls and checkout button.
 * @module components/kiosk/CartSheet
 */

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { QuantityStepper } from "./QuantityStepper";
import { Separator } from "../ui/separator";
import { Trash2, Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { CartItem } from "../../types";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { translatePage } from "@/utils/translate";

// const productNameTranslations: Record<string, Record<string, string>> = {
//   "Bowl": { es: "Cuenco", fr: "Bol", zh: "碗" },
//   "Plate": { es: "Plato", fr: "Assiette", zh: "盘" },
//   "Bigger Plate": { es: "Plato Grande", fr: "Grande Assiette", zh: "大盘" },
//   "Fried Rice": { es: "Arroz Frito", fr: "Riz Frit", zh: "炒米" },
//   "Chow Mein": { es: "Chow Mein", fr: "Chow Mein", zh: "炒面" },
//   "White Rice": { es: "Arroz Blanco", fr: "Riz Blanc", zh: "白米" },
//   "Super Greens": { es: "Super Greens", fr: "Super Greens", zh: "超级绿菜" },
//   "Orange Chicken": { es: "Pollo a la Naranja", fr: "Poulet à l'Orange", zh: "橙鸡" },
//   "Beijing Beef": { es: "Res de Beijing", fr: "Boeuf de Pékin", zh: "北京牛肉" },
//   "Broccoli Beef": { es: "Res con Brócoli", fr: "Boeuf aux Brocoli", zh: "西兰花牛肉" },
//   "Kung Pao Chicken": { es: "Pollo Kung Pao", fr: "Poulet Kung Pao", zh: "宫保鸡丁" },
//   "Honey Walnut Shrimp": { es: "Camarón con Miel y Nueces", fr: "Crevette Miel et Noix", zh: "蜜汁核桃虾" },
//   "Grilled Teriyaki Chicken": { es: "Pollo Teriyaki a la Parrilla", fr: "Poulet Teriyaki Grillé", zh: "烤照烧鸡" }
// };

// const comboDescriptionTranslations: Record<string, Record<string, string>> = {
//   "1 Side & 1 Entree": { es: "1 Lado & 1 Entrada", fr: "1 Accompagnement & 1 Plat Principal", zh: "1个配菜 & 1个主菜" },
//   "1 Side & 2 Entrees": { es: "1 Lado & 2 Entradas", fr: "1 Accompagnement & 2 Plats Principaux", zh: "1个配菜 & 2个主菜" },
//   "1 Side & 3 Entrees": { es: "1 Lado & 3 Entradas", fr: "1 Accompagnement & 3 Plats Principaux", zh: "1个配菜 & 3个主菜" },
// };

// function getTranslatedComboDescription(description: string, lang: string): string {
//   if (lang === "en") return description;
//   return comboDescriptionTranslations[description]?.[lang] || description;
// }

// function getTranslatedProductName(englishName: string, lang: string): string {
//   if (lang === "en") return englishName;
//   return productNameTranslations[englishName]?.[lang] || englishName;
// }

const dynamicTranslations: Record<string, Record<string, string>> = {
  "Your Cart": { es: "Tu Carrito", fr: "Votre Panier", zh: "您的购物车" },
  "Your shopping cart is empty": { es: "Tu carrito de compras está vacío", fr: "Votre panier est vide", zh: "您的购物车是空的" },
  "Your Cart is Empty": { es: "Tu Carrito está Vacío", fr: "Votre Panier est Vide", zh: "您的购物车是空的" },
  "Add some delicious items to get started!": { es: "¡Agrega algunos artículos deliciosos para comenzar!", fr: "Ajoutez des articles délicieux pour commencer!", zh: "添加一些美味的商品来开始！" },
  "Start Shopping": { es: "Comenzar Compras", fr: "Commencer les Achats", zh: "开始购物" },
  "Close": { es: "Cerrar", fr: "Fermer", zh: "关闭" },
  "Review and manage items in your cart": { es: "Revisa y gestiona los artículos en tu carrito", fr: "Examinez et gérez les articles dans votre panier", zh: "查看和管理购物车中的商品" },
  "Sides": { es: "Acompañamientos", fr: "Accompagnements", zh: "配菜" },
  "Entrees": { es: "Platos Principales", fr: "Plats Principaux", zh: "主菜" },
  "Remove": { es: "Eliminar", fr: "Supprimer", zh: "移除" },
  "Subtotal": { es: "Subtotal", fr: "Sous-total", zh: "小计" },
  "Tax (8.25%)": { es: "Impuesto (8.25%)", fr: "Taxe (8.25%)", zh: "税（8.25%）" },
  "Total": { es: "Total", fr: "Total", zh: "总计" },
  "Add More Items": { es: "Agregar Más Artículos", fr: "Ajouter Plus d'Articles", zh: "添加更多商品" },
  "Checkout": { es: "Pagar", fr: "Passer la Commande", zh: "结账" },
  "Half & Half": { es: "Mitad y Mitad", fr: "Moitié-Moitié", zh: "各半" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: () => void;
}

export function CartSheet({
  open,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout
}: CartSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();

  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  const sheetClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.0825;
  const total = subtotal + tax;

  const handleCheckoutWithTTS = () => {
    if (!textToSpeechEnabled) {
      onCheckout();
      return;
    }
    const itemKey = 'checkout-button';
    const count = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = count + 1;

    if (count === 0) {
      const checkoutText = `${translateDynamicString("Checkout", currentLang)}. ${translateDynamicString("Total", currentLang)}: $${total.toFixed(2)}`;
      speak(checkoutText, true, currentLang);
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (count === 1) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      onCheckout();
    }
  };

  const aggregateSelections = (items: any[]) => {
    const counts: Record<string, { name: string; count: number }> = {};
    items.forEach(sel => {
      const key = String(sel.id ?? sel.name);
      if (!counts[key]) counts[key] = { name: sel.name, count: 0 };
      counts[key].count += 1;
    });
    return Object.values(counts);
  };

  useEffect(() => {
    if (!open) return;
    // Use setTimeout to ensure DOM is fully rendered before translating
    const timer = setTimeout(() => {
      try {
        translatePage(currentLang);
      } catch (err) {
        console.error("Error running translatePage in CartSheet:", err);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [open, currentLang]);

  useEffect(() => {
    if (open && cart.length === 0) {
      onClose();
    }
  }, [open, cart.length, onClose]);

  if (cart.length === 0) {
    return (
      <Sheet open={open} onOpenChange={onClose}>
        <SheetContent
          side="right"
          fullPage
          className={`${sheetClasses} w-full h-full max-w-none p-0 flex flex-col overflow-y-auto`}
        >
          <SheetHeader>
            <SheetTitle>{translateDynamicString("Your Cart", currentLang)}</SheetTitle>
            <SheetDescription className="sr-only">
              {translateDynamicString("Your shopping cart is empty", currentLang)}
            </SheetDescription>
          </SheetHeader>

          <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <div className="text-center max-w-md">
              <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
                <svg className="w-16 h-16 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="mb-4">{translateDynamicString("Your Cart is Empty", currentLang)}</h3>
              <p className="text-muted-foreground mb-8">
                {translateDynamicString("Add some delicious items to get started!", currentLang)}
              </p>
              <Button size="lg" className="h-14 px-8" onClick={onClose}>
                {translateDynamicString("Start Shopping", currentLang)}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        side="right"
        fullPage
        className={`${sheetClasses} w-full h-full max-w-none p-0 flex flex-col overflow-hidden`}
      >
        <SheetHeader className="border-b p-6 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SheetTitle>{translateDynamicString("Your Cart", currentLang)}</SheetTitle>
            <Button variant="ghost" size="lg" onClick={onClose} className="h-12">
              {translateDynamicString("Close", currentLang)}
            </Button>
          </div>
          <SheetDescription className="sr-only">
            {translateDynamicString("Review and manage items in your cart", currentLang)}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6 space-y-4">
            {cart.map((item, index) => (
              <Card key={index} className="p-6">
                <div className="flex gap-4">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-32 h-24 object-contain rounded"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 data-i18n>{item.product.name}</h4>
                        <p className="text-muted-foreground text-sm" data-i18n>
                          {item.product.description}
                        </p>
                        {item.comboSelections && (
                          <div className="mt-2 text-sm">
                            <p className="text-muted-foreground">
                              {translateDynamicString("Sides", currentLang)}:{' '}
                              {(() => {
                                const sides = item.comboSelections.sides || (item.comboSelections.side ? [item.comboSelections.side] : []);
                                const aggregatedSides = aggregateSelections(sides);
                                // Check for Half & Half: Bowl/Plate/Bigger Plate with 2 different sides
                                const isHalfAndHalf = ['Bowl', 'Plate', 'Bigger Plate'].includes(item.product.name) &&
                                  sides.length === 2 && aggregatedSides.length === 2;
                                return (
                                  <>
                                    {isHalfAndHalf && (
                                      <span className="inline-flex items-center bg-[#C8102E] text-white text-xs px-1.5 py-0.5 rounded mr-1">
                                        {translateDynamicString("Half & Half", currentLang)}
                                      </span>
                                    )}
                                    {aggregatedSides.map((s, i, arr) => (
                                      <span key={`${s.name}-${i}`} data-i18n>
                                        {s.name}{s.count > 1 ? ` x${s.count}` : ''}{i < arr.length - 1 ? ', ' : ''}
                                      </span>
                                    ))}
                                  </>
                                );
                              })()}
                            </p>
                            <p className="text-muted-foreground">
                              {translateDynamicString("Entrees", currentLang)}:{' '}
                              {aggregateSelections(item.comboSelections.entrees).map((e, i, arr) => (
                                <span key={`${e.name}-${i}`} className="inline-flex items-center gap-1">
                                  <span data-i18n>
                                    {e.name}{e.count > 1 ? ` x${e.count}` : ''}
                                  </span>
                                  {e.is_premium && (
                                    <Badge variant="outline" className="text-xs px-1.5 py-0">
                                      +${(e.premium_charge || 1.3).toFixed(2)}
                                    </Badge>
                                  )}
                                  {i < arr.length - 1 && <span>, </span>}
                                </span>
                              ))}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="text-xl">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <QuantityStepper
                        value={item.quantity}
                        onChange={(qty) => onUpdateQuantity(index, qty)}
                      />
                      <Button
                        variant="ghost"
                        size="lg"
                        className="h-12 text-destructive hover:text-destructive"
                        onClick={() => onRemoveItem(index)}
                      >
                        <Trash2 className="w-5 h-5 mr-2" />
                        {translateDynamicString("Remove", currentLang)}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>

        {/* Bottom Summary */}
        <div className="border-t p-6 bg-card shrink-0">
          <div className="space-y-4">
            <Card className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span>{translateDynamicString("Subtotal", currentLang)}</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{translateDynamicString("Tax (8.25%)", currentLang)}</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-3xl">
                  <span>{translateDynamicString("Total", currentLang)}</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </Card>

            <div className="flex flex-wrap gap-4">
              <Button
                variant="outline"
                size="lg"
                className="h-14 flex-1 gap-2"
                onClick={onClose}
              >
                <Plus className="w-5 h-5" />
                {translateDynamicString("Add More Items", currentLang)}
              </Button>
              <Button
                size="lg"
                className="h-14 flex-1 text-lg"
                onClick={handleCheckoutWithTTS}
              >
                {translateDynamicString("Checkout", currentLang)} • ${total.toFixed(2)}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
