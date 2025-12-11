/**
 * @fileoverview Checkout sheet for kiosk order completion.
 * Handles order type selection, payment method, and order submission.
 * @module components/kiosk/CheckoutSheet
 */

import { useEffect, useState, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { CreditCard, Smartphone, Gift, Loader2, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { Switch } from "../ui/switch";
import { CartItem } from "../../types";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useCustomer } from "../../contexts/CustomerContext";
import { translatePage } from "@/utils/translate";

/** Translation strings for checkout UI elements. */
const dynamicTranslations: Record<string, Record<string, string>> = {
  "Checkout": { es: "Pagar", fr: "Passe la Commande", zh: "结账" },
  "Back": { es: "Atrás", fr: "Retour", zh: "返回" },
  "Complete your order by selecting payment method": { es: "Completa tu pedido seleccionando el método de pago", fr: "Terminez votre commande en sélectionnant le mode de paiement", zh: "通过选择付款方式完成您的订单" },
  "Select Order Type": { es: "Selecciona Tipo de Pedido", fr: "Sélectionnez le Type de Commande", zh: "选择订单类型" },
  "Dine In": { es: "Comer Aquí", fr: "Sur Place", zh: "堂食" },
  "Eat in restaurant": { es: "Comer en el restaurante", fr: "Manger au restaurant", zh: "在餐厅用餐" },
  "To Go": { es: "Para Llevar", fr: "À Emporter", zh: "外带" },
  "Take out": { es: "Para llevar", fr: "À emporter", zh: "打包带走" },
  "Select Payment Method": { es: "Selecciona Método de Pago", fr: "Sélectionnez le Mode de Paiement", zh: "选择付款方式" },
  "Credit/Debit Card": { es: "Tarjeta de Crédito/Débito", fr: "Carte de Crédit/Débit", zh: "信用卡/借记卡" },
  "Mobile Pay": { es: "Pago Móvil", fr: "Paiement Mobile", zh: "移动支付" },
  "Gift Card": { es: "Tarjeta de Regalo", fr: "Carte Cadeau", zh: "礼卡" },
  "Email Receipt (Optional)": { es: "Recibo por Correo Electrónico (Opcional)", fr: "Reçu par Email (Optionnel)", zh: "电子邮件收据（可选）" },
  "Send receipt to your account email?": { es: "¿Enviar recibo a tu correo de cuenta?", fr: "Envoyer le reçu à l'email de votre compte ?", zh: "发送收据到您的账户邮箱？" },
  "Use your account email on file": { es: "Usar el correo de tu cuenta", fr: "Utiliser l'email de votre compte", zh: "使用账户邮箱" },
  "Use a different email (or skip)": { es: "Usar otro correo (o omitir)", fr: "Utiliser un autre email (ou passer)", zh: "使用其他邮箱（或跳过）" },
  "Email Address": { es: "Dirección de Correo Electrónico", fr: "Adresse Email", zh: "电子邮件地址" },
  "Order Summary": { es: "Resumen del Pedido", fr: "Résumé de la Commande", zh: "订单摘要" },
  "Items": { es: "Artículos", fr: "Articles", zh: "商品" },
  "Subtotal": { es: "Subtotal", fr: "Sous-total", zh: "小计" },
  "Tax (8.25%)": { es: "Impuesto (8.25%)", fr: "Taxe (8.25%)", zh: "税（8.25%）" },
  "Total": { es: "Total", fr: "Total", zh: "总计" },
  "Pay": { es: "Pagar", fr: "Payer", zh: "支付" },
  "Processing...": { es: "Procesando...", fr: "Traitement...", zh: "处理中..." },
  "Half & Half": { es: "Mitad y Mitad", fr: "Moitié-Moitié", zh: "各半" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onComplete: (paymentMethod: string, email?: string, orderType?: "dine-in" | "to-go") => void;
  processing?: boolean;
  /** Whether a reward/loyalty discount is applied. */
  rewardApplied?: boolean;
  /** Display label for the applied reward. */
  rewardLabel?: string;
}

const paymentMethods = [
  { id: "card", name: "Credit/Debit Card", translationKey: "Credit/Debit Card", icon: CreditCard },
  { id: "mobile", name: "Mobile Pay", translationKey: "Mobile Pay", icon: Smartphone },
  { id: "gift", name: "Gift Card", translationKey: "Gift Card", icon: Gift }
];

export function CheckoutSheet({ open, onClose, cart, onComplete, processing = false, rewardApplied = false, rewardLabel }: CheckoutSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const { customer } = useCustomer();

  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  const sheetClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");
  const [orderType, setOrderType] = useState<"dine-in" | "to-go" | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<string>("card");
  const [email, setEmail] = useState("");
  const [sendReceipt, setSendReceipt] = useState<boolean>(false);
  const cartIds = cart.map((item) => item.product.id).join("|");

  useEffect(() => {
    // When the sheet opens or the logged-in customer changes, preload their email and opt-in
    const defaultEmail = customer?.email ?? "";
    setEmail(defaultEmail);
    setSendReceipt(!!defaultEmail);
  }, [customer, open]);

  useEffect(() => {
    if (!open) return;
    if (currentLang === "en") return;
    // Use setTimeout to ensure DOM is fully rendered before translating
    const timer = setTimeout(() => {
      try {
        translatePage(currentLang);
      } catch (err) {
        console.error("Error running translatePage in CheckoutSheet:", err);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [open, currentLang, cartIds]);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.0825;
  const total = subtotal + tax;

  const handlePaymentMethodClickWithTTS = (methodId: string, methodName: string) => {
    if (processing) return;
    if (!textToSpeechEnabled) {
      setSelectedPayment(methodId);
      return;
    }
    const itemKey = `payment-${methodId}`;
    const count = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = count + 1;

    if (count === 0) {
      speak(translateDynamicString(methodName, currentLang), true, currentLang);
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (count === 1) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      setSelectedPayment(methodId);
    }
  };

  const handlePayWithTTS = () => {
    if (processing) return;
    if (!textToSpeechEnabled) {
      handleComplete();
      return;
    }
    const itemKey = 'pay-button';
    const count = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = count + 1;

    if (count === 0) {
      const payText = `${translateDynamicString("Pay", currentLang)} $${total.toFixed(2)}`;
      speak(payText, true, currentLang);
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (count === 1) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      handleComplete();
    }
  };

  const handleComplete = () => {
    if (processing) return;
    const wantsEmail = sendReceipt || (!!email && email.trim().length > 0);
    const emailToSend = sendReceipt ? (customer?.email || email || "") : email.trim();
    onComplete(selectedPayment, wantsEmail ? emailToSend || undefined : undefined, orderType!);
    // Reset state
    setOrderType(null);
    setSelectedPayment("card");
    const defaultEmail = customer?.email ?? "";
    setEmail(defaultEmail);
    setSendReceipt(!!defaultEmail);
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        side="right"
        fullPage
        className={`${sheetClasses} w-full h-full max-w-none p-0 flex flex-col overflow-hidden`}
      >
        <SheetHeader className="border-b p-6 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SheetTitle>{translateDynamicString("Checkout", currentLang)}</SheetTitle>
            <Button variant="ghost" size="lg" onClick={onClose} className="h-12">
              {translateDynamicString("Back", currentLang)}
            </Button>
          </div>
          <SheetDescription className="sr-only">
            {translateDynamicString("Complete your order by selecting payment method", currentLang)}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
              {/* Order Summary (left column) */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold">{translateDynamicString("Order Summary", currentLang)}</h3>
                <Card className="p-6 space-y-4">
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                      {translateDynamicString("Items", currentLang)}
                    </h4>
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2">
                      {cart.map((item, idx) => (
                        <div key={`${item.product.id}-${idx}`} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.product.image}
                              alt={item.product.name}
                              className="w-12 h-12 rounded object-cover"
                            />
                            <div className="min-w-0">
                              <p className="font-medium truncate" data-i18n>{item.product.name}</p>
                              {item.comboSelections && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {(() => {
                                    const sides =
                                      (item.comboSelections as any).sides ??
                                      ((item.comboSelections as any).side ? [(item.comboSelections as any).side] : []);
                                    const sideNames = sides.map((s: any) => s.name);
                                    const entreeNames =
                                      (item.comboSelections as any).entrees?.map((e: any) => e.name) ?? [];

                                    // Check for Half & Half: Bowl/Plate/Bigger Plate with 2 different sides
                                    const isHalfAndHalf = ['Bowl', 'Plate', 'Bigger Plate'].includes(item.product.name) &&
                                      sides.length === 2 && new Set(sideNames).size === 2;

                                    const formatNames = (names: string[]) => {
                                      const counts: Record<string, number> = {};
                                      names.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
                                      return Object.entries(counts)
                                        .map(([name, count]) => count > 1 ? `${name} x${count}` : name)
                                        .join(", ");
                                    };

                                    const parts: string[] = [];
                                    if (isHalfAndHalf) {
                                      parts.push(`[${translateDynamicString("Half & Half", currentLang)}] ${formatNames(sideNames)}`);
                                    } else if (sideNames.length) {
                                      parts.push(formatNames(sideNames));
                                    }
                                    if (entreeNames.length) parts.push(formatNames(entreeNames));
                                    return <span data-i18n>{parts.join(" | ")}</span>;
                                  })()}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-sm text-muted-foreground whitespace-nowrap">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span>{translateDynamicString("Subtotal", currentLang)}</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                {rewardApplied && (
                  <div className="flex items-center justify-between text-green-700">
                      <span>Reward: {rewardLabel || "Applied"}</span>
                      <span>-$0.00</span>
                    </div>
                  )}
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
              </div>

              {/* Main content (right column) */}
              <div className="lg:col-span-3 space-y-8">
                {/* Order Type */}
                <div>
                  <h3 className="mb-4">{translateDynamicString("Select Order Type", currentLang)}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <Card
                      className={`cursor-pointer transition-all p-6 ${
                        orderType === "dine-in"
                          ? "border-2 border-primary shadow-lg"
                          : "border-2 border-transparent hover:border-muted"
                      } ${processing ? "opacity-75 pointer-events-none" : ""}`}
                      onClick={() => !processing && setOrderType("dine-in")}
                    >
                      <div className="text-center">
                        <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
                          orderType === "dine-in" ? "bg-primary" : "bg-muted"
                        }`}>
                          <UtensilsCrossed className={`w-8 h-8 ${
                            orderType === "dine-in" ? "text-primary-foreground" : "text-foreground"
                          }`} />
                        </div>
                        <h4 className="text-base font-medium">{translateDynamicString("Dine In", currentLang)}</h4>
                        <p className="text-sm text-muted-foreground">{translateDynamicString("Eat in restaurant", currentLang)}</p>
                      </div>
                    </Card>
                    <Card
                      className={`cursor-pointer transition-all p-6 ${
                        orderType === "to-go"
                          ? "border-2 border-primary shadow-lg"
                          : "border-2 border-transparent hover:border-muted"
                      } ${processing ? "opacity-75 pointer-events-none" : ""}`}
                      onClick={() => !processing && setOrderType("to-go")}
                    >
                      <div className="text-center">
                        <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
                          orderType === "to-go" ? "bg-primary" : "bg-muted"
                        }`}>
                          <ShoppingBag className={`w-8 h-8 ${
                            orderType === "to-go" ? "text-primary-foreground" : "text-foreground"
                          }`} />
                        </div>
                        <h4 className="text-base font-medium">{translateDynamicString("To Go", currentLang)}</h4>
                        <p className="text-sm text-muted-foreground">{translateDynamicString("Take out", currentLang)}</p>
                      </div>
                    </Card>
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <h3 className="mb-4">{translateDynamicString("Select Payment Method", currentLang)}</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {paymentMethods.map((method) => {
                      const Icon = method.icon;
                      return (
                        <Card
                          key={method.id}
                          className={`cursor-pointer transition-all p-6 ${
                            selectedPayment === method.id
                              ? "border-2 border-primary shadow-lg"
                              : "border-2 border-transparent hover:border-muted"
                          } ${processing ? "opacity-75 pointer-events-none" : ""}`}
                          onClick={() => handlePaymentMethodClickWithTTS(method.id, method.translationKey)}
                        >
                          <div className="text-center">
                            <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
                              selectedPayment === method.id ? "bg-primary" : "bg-muted"
                            }`}>
                              <Icon className={`w-8 h-8 ${
                                selectedPayment === method.id ? "text-primary-foreground" : "text-foreground"
                              }`} />
                            </div>
                            <h4 className="text-base">{translateDynamicString(method.translationKey, currentLang)}</h4>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                {/* Email Receipt (Optional) */}
                <div>
                  <h3 className="mb-4">{translateDynamicString("Email Receipt (Optional)", currentLang)}</h3>
                  <Card className="p-6">
                    {customer && (
                      <>
                        <div className="flex items-center justify-between gap-4">
                          <div className="space-y-1">
                            <p className="font-medium">
                              {translateDynamicString("Send receipt to your account email?", currentLang)}
                            </p>
                            <p className="text-sm text-muted-foreground break-all">{customer.email}</p>
                          </div>
                          <Switch
                            checked={sendReceipt}
                            onCheckedChange={(checked) => {
                              setSendReceipt(checked);
                              if (checked && customer.email) {
                                setEmail(customer.email);
                              } else if (!checked && customer.email === email) {
                                setEmail("");
                              }
                            }}
                            disabled={processing}
                            aria-label={translateDynamicString("Use your account email on file", currentLang)}
                          />
                        </div>
                        <Separator className="my-4" />
                      </>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="email">{translateDynamicString("Email Address", currentLang)}</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-14 text-lg"
                        disabled={processing || (!!customer?.email && sendReceipt)}
                      />
                      {customer?.email && (
                        <p className="text-xs text-muted-foreground">
                          {translateDynamicString(
                            sendReceipt ? "Use your account email on file" : "Use a different email (or skip)",
                            currentLang
                          )}
                        </p>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        {/* Bottom Action Bar */}
        <div className="border-t p-6 bg-card shrink-0">
          <Button
            size="lg"
            className="w-full h-16 text-xl"
            onClick={handlePayWithTTS}
            disabled={processing || orderType === null}
            aria-busy={processing}
          >
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                {translateDynamicString("Processing...", currentLang)}
              </>
            ) : (
              <>
                {translateDynamicString("Pay", currentLang)} ${total.toFixed(2)}
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
