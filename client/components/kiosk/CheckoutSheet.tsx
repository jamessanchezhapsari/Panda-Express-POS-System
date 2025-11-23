import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { CreditCard, Smartphone, Gift } from "lucide-react";
import { CartItem } from "../../types";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";

const dynamicTranslations: Record<string, Record<string, string>> = {
  "Checkout": { es: "Pagar", fr: "Passe la Commande", zh: "结账" },
  "Back": { es: "Atrás", fr: "Retour", zh: "返回" },
  "Complete your order by selecting payment method and adding tip": { es: "Completa tu pedido seleccionando el método de pago y agregando propina", fr: "Terminez votre commande en sélectionnant le mode de paiement et en ajoutant un pourboire", zh: "通过选择付款方式并添加小费来完成订单" },
  "Select Payment Method": { es: "Selecciona Método de Pago", fr: "Sélectionnez le Mode de Paiement", zh: "选择付款方式" },
  "Credit/Debit Card": { es: "Tarjeta de Crédito/Débito", fr: "Carte de Crédit/Débit", zh: "信用卡/借记卡" },
  "Mobile Pay": { es: "Pago Móvil", fr: "Paiement Mobile", zh: "移动支付" },
  "Gift Card": { es: "Tarjeta de Regalo", fr: "Carte Cadeau", zh: "礼卡" },
  "Add a Tip?": { es: "¿Agregar Propina?", fr: "Ajouter un Pourboire?", zh: "添加小费？" },
  "No Tip": { es: "Sin Propina", fr: "Pas de Pourboire", zh: "无小费" },
  "Tip amount": { es: "Cantidad de propina", fr: "Montant du pourboire", zh: "小费金额" },
  "Email Receipt (Optional)": { es: "Recibo por Correo Electrónico (Opcional)", fr: "Reçu par Email (Optionnel)", zh: "电子邮件收据（可选）" },
  "Email Address": { es: "Dirección de Correo Electrónico", fr: "Adresse Email", zh: "电子邮件地址" },
  "Order Summary": { es: "Resumen del Pedido", fr: "Résumé de la Commande", zh: "订单摘要" },
  "Subtotal": { es: "Subtotal", fr: "Sous-total", zh: "小计" },
  "Tax (8.25%)": { es: "Impuesto (8.25%)", fr: "Taxe (8.25%)", zh: "税（8.25%）" },
  "Tip": { es: "Propina", fr: "Pourboire", zh: "小费" },
  "Total": { es: "Total", fr: "Total", zh: "总计" },
  "Pay": { es: "Pagar", fr: "Payer", zh: "支付" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onComplete: (paymentMethod: string, tip: number, email?: string) => void;
}

const paymentMethods = [
  { id: "card", name: "Credit/Debit Card", translationKey: "Credit/Debit Card", icon: CreditCard },
  { id: "mobile", name: "Mobile Pay", translationKey: "Mobile Pay", icon: Smartphone },
  { id: "gift", name: "Gift Card", translationKey: "Gift Card", icon: Gift }
];

const tipOptions = [
  { label: "No Tip", translationKey: "No Tip", value: 0 },
  { label: "10%", translationKey: "10%", value: 0.10 },
  { label: "15%", translationKey: "15%", value: 0.15 },
  { label: "20%", translationKey: "20%", value: 0.20 }
];

export function CheckoutSheet({ open, onClose, cart, onComplete }: CheckoutSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const sheetClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");
  const [selectedPayment, setSelectedPayment] = useState<string>("card");
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [email, setEmail] = useState("");

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.0825;
  const tipAmount = subtotal * selectedTip;
  const total = subtotal + tax + tipAmount;

  const handleComplete = () => {
    onComplete(selectedPayment, tipAmount, email || undefined);
    // Reset state
    setSelectedPayment("card");
    setSelectedTip(0);
    setEmail("");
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
            {translateDynamicString("Complete your order by selecting payment method and adding tip", currentLang)}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6 space-y-8">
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
                      }`}
                      onClick={() => setSelectedPayment(method.id)}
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

            {/* Tip Selection */}
            <div>
              <h3 className="mb-4">{translateDynamicString("Add a Tip?", currentLang)}</h3>
              <div className="grid grid-cols-4 gap-4">
                {tipOptions.map((option) => (
                  <Button
                    key={option.value}
                    variant={selectedTip === option.value ? "default" : "outline"}
                    size="lg"
                    className="h-16 text-lg"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedTip(option.value);
                    }}
                  >
                    {translateDynamicString(option.translationKey, currentLang)}
                  </Button>
                ))}
              </div>
              {selectedTip > 0 && (
                <p className="text-muted-foreground text-center mt-3">
                  {translateDynamicString("Tip amount", currentLang)}: ${tipAmount.toFixed(2)}
                </p>
              )}
            </div>

            {/* Email Receipt (Optional) */}
            <div>
              <h3 className="mb-4">{translateDynamicString("Email Receipt (Optional)", currentLang)}</h3>
              <Card className="p-6">
                <div className="space-y-2">
                  <Label htmlFor="email">{translateDynamicString("Email Address", currentLang)}</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-14 text-lg"
                  />
                </div>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <h3 className="mb-4">{translateDynamicString("Order Summary", currentLang)}</h3>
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
                  {tipAmount > 0 && (
                    <div className="flex items-center justify-between">
                      <span>{translateDynamicString("Tip", currentLang)} ({(selectedTip * 100).toFixed(0)}%)</span>
                      <span>${tipAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex items-center justify-between text-3xl">
                    <span>{translateDynamicString("Total", currentLang)}</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </ScrollArea>

        {/* Bottom Action Bar */}
        <div className="border-t p-6 bg-card shrink-0">
          <Button 
            size="lg"
            className="w-full h-16 text-xl"
            onClick={() => {
              handleComplete();
            }}
          >
            {translateDynamicString("Pay", currentLang)} ${total.toFixed(2)}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
