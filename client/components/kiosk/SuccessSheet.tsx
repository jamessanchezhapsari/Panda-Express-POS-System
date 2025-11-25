import { useEffect } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Card } from "../ui/card";
import { Check, Clock } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";

const dynamicTranslations: Record<string, Record<string, string>> = {
  "Order Confirmed": { es: "Pedido Confirmado", fr: "Commande Confirmée", zh: "订单已确认" },
  "Your order has been confirmed and will be ready in minutes": { es: "Tu pedido ha sido confirmado y estará listo en minutos", fr: "Votre commande a été confirmée et sera prête en minutes", zh: "您的订单已确认，将在分钟内准备好" },
  "Order Confirmed!": { es: "¡Pedido Confirmado!", fr: "Commande Confirmée!", zh: "订单已确认！" },
  "Thank you, for your order. You earned points!": { es: "¡Gracias! Ganaste puntos!", fr: "Merci! Vous avez gagné des points!", zh: "谢谢！您赚得积分！" },
  "Thank you for your order. You could have earned points by signing in!": { es: "Gracias por tu pedido. ¡Podrías haber ganado puntos iniciando sesión!", fr: "Merci pour votre commande. Vous auriez pu gagner des points en vous connectant!", zh: "感谢您的订单。您可以通过登录赚取积分！" },
  "Order Number": { es: "Número de Pedido", fr: "Numéro de Commande", zh: "订单号" },
  "Estimated time": { es: "Tiempo estimado", fr: "Temps estimé", zh: "估计时间" },
  "minutes": { es: "minutos", fr: "minutes", zh: "分钟" },
  "Scan for order status": { es: "Escanear para estado del pedido", fr: "Scanner pour l'état de la commande", zh: "扫描查看订单状态" },
  "Pickup Instructions": { es: "Instrucciones de Recogida", fr: "Instructions de Retrait", zh: "取货说明" },
  "Please wait for your order number to be called. Pick up your order at the counter when ready.": { es: "Por favor espera a que se llame tu número de pedido. Recoge tu pedido en el mostrador cuando esté listo.", fr: "Veuillez attendre que votre numéro de commande soit appelé. Récupérez votre commande au comptoir quand elle est prête.", zh: "请等待您的订单号被叫出。准备好后在柜台取货。" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface SuccessSheetProps {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  estimatedTime: number;
  customerName?: string;
  pointsEarned?: number;
}

export function SuccessSheet({ open, onClose, orderNumber, estimatedTime, customerName, pointsEarned }: SuccessSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const sheetClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  // Announce order confirmation
  useEffect(() => {
    if (open && textToSpeechEnabled) {
      const orderConfirmed = translateDynamicString("Order Confirmed!", currentLang);
      const orderNum = `${translateDynamicString("Order Number", currentLang)} ${orderNumber}`;
      const estimatedText = `${translateDynamicString("Estimated time", currentLang)} ${estimatedTime} ${translateDynamicString("minutes", currentLang)}`;
      const successText = `${orderConfirmed} ${orderNum}. ${estimatedText}`;
      speak(successText, true, currentLang);
    }
  }, [open, textToSpeechEnabled, orderNumber, estimatedTime, speak, currentLang]);
  return (
    <Sheet open={open} onOpenChange={() => {}}>
      <SheetContent side="right" className={`${sheetClasses} w-full sm:max-w-2xl p-0 flex flex-col pointer-events-none overflow-y-auto`} style={{ maxHeight: '100vh' }}> 
        <SheetTitle className="sr-only">{translateDynamicString("Order Confirmed", currentLang)}</SheetTitle>
        <SheetDescription className="sr-only">
          {translateDynamicString("Your order has been confirmed and will be ready in minutes", currentLang)}
        </SheetDescription>
        <div className="border-b p-6">
          <div className="flex items-center justify-center">
            <img src={pandaLogo} alt="Panda Express" className="w-40 h-auto object-contain mx-auto" />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-xl w-full text-center">
            {/* Success Icon */}
            <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="w-16 h-16 text-green-600" />
            </div>

            <h2 className="mb-4">{translateDynamicString("Order Confirmed!", currentLang)}</h2>
            {customerName && pointsEarned !== undefined ? (
              <p className="text-muted-foreground text-lg mb-8">
                {translateDynamicString("Thank you, for your order. You earned points!", currentLang).replace("Thank you,", `Thank you, ${customerName}`).replace("points", `${pointsEarned} points`)}
              </p>
            ) : (
              <p className="text-muted-foreground text-lg mb-8">
                {translateDynamicString("Thank you for your order. You could have earned points by signing in!", currentLang).replace("points", `${pointsEarned || 0} points`)}
              </p>
            )}

            {/* Order Number Card */}
            <Card className="p-8 mb-8">
              <div className="space-y-6">
                <div>
                  <p className="text-muted-foreground mb-2">{translateDynamicString("Order Number", currentLang)}</p>
                  <h1 className="text-6xl tracking-wider">#{orderNumber}</h1>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 text-lg">
                  <Clock className="w-6 h-6 text-muted-foreground" />
                  <span>{translateDynamicString("Estimated time", currentLang)}: {estimatedTime} {translateDynamicString("minutes", currentLang)}</span>
                </div>

                {/* QR Code Placeholder */}
                <div className="pt-6">
                  <p className="text-muted-foreground mb-4">{translateDynamicString("Scan for order status", currentLang)}</p>
                  <div className="w-48 h-48 mx-auto bg-muted rounded-lg flex items-center justify-center">
                    <svg className="w-40 h-40" viewBox="0 0 100 100">
                      <rect x="0" y="0" width="100" height="100" fill="white" />
                      <rect x="5" y="5" width="20" height="20" fill="black" />
                      <rect x="35" y="5" width="10" height="10" fill="black" />
                      <rect x="55" y="5" width="10" height="10" fill="black" />
                      <rect x="75" y="5" width="20" height="20" fill="black" />
                      <rect x="5" y="35" width="10" height="10" fill="black" />
                      <rect x="45" y="35" width="10" height="10" fill="black" />
                      <rect x="85" y="35" width="10" height="10" fill="black" />
                      <rect x="5" y="55" width="10" height="10" fill="black" />
                      <rect x="25" y="55" width="10" height="10" fill="black" />
                      <rect x="65" y="55" width="10" height="10" fill="black" />
                      <rect x="5" y="75" width="20" height="20" fill="black" />
                      <rect x="35" y="85" width="10" height="10" fill="black" />
                      <rect x="55" y="85" width="10" height="10" fill="black" />
                      <rect x="75" y="75" width="20" height="20" fill="black" />
                    </svg>
                  </div>
                </div>
              </div>
            </Card>

            {/* Pickup Instructions */}
            <Card className="p-6 bg-muted border-0 mb-8">
              <h4 className="mb-2">{translateDynamicString("Pickup Instructions", currentLang)}</h4>
              <p className="text-muted-foreground">
                {translateDynamicString("Please wait for your order number to be called. Pick up your order at the counter when ready.", currentLang)}
              </p>
            </Card>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

