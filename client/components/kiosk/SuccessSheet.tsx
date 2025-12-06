import { useEffect, useState, useRef } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ScrollArea } from "../ui/scroll-area";
import { Check, Clock, Mail, Lock, Loader2 } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useCustomer } from "../../contexts/CustomerContext";
import { API_BASE_URL } from "../../config";
import { CustomerRegistrationDialog } from "../CustomerRegistrationDialog";

const dynamicTranslations: Record<string, Record<string, string>> = {
  "Order Confirmed": { es: "Pedido Confirmado", fr: "Commande Confirmée", zh: "订单已确认" },
  "Your order has been confirmed and will be ready in minutes": { es: "Tu pedido ha sido confirmado y estará listo en minutos", fr: "Votre commande a été confirmée et sera prête en minutes", zh: "您的订单已确认，将在分钟内准备好" },
  "Order Confirmed!": { es: "¡Pedido Confirmado!", fr: "Commande Confirmée!", zh: "订单已确认！" },
  "Thank you, for your order. You earned points!": { es: "¡Gracias! Ganaste puntos!", fr: "Merci! Vous avez gagné des points!", zh: "谢谢！您赚得积分！" },
  "Thank you for your order. You could have earned points by signing in!": { es: "Gracias por tu pedido. ¡Podrías haber ganado puntos iniciando sesión!", fr: "Merci pour votre commande. Vous auriez pu gagner des points en vous connectant!", zh: "感谢您的订单。您可以通过登录赚取积分！" },
  "Order Number": { es: "Número de Pedido", fr: "Numéro de Commande", zh: "订单号" },
  "Estimated time": { es: "Tiempo estimado", fr: "Temps estimé", zh: "估计时间" },
  "minutes": { es: "minutos", fr: "minutes", zh: "分钟" },
  "Pickup Instructions": { es: "Instrucciones de Recogida", fr: "Instructions de Retrait", zh: "取货说明" },
  "Please wait for your order number to be called. Pick up your order at the counter when ready.": { es: "Por favor espera a que se llame tu número de pedido. Recoge tu pedido en el mostrador cuando esté listo.", fr: "Veuillez attendre que votre numéro de commande soit appelé. Récupérez votre commande au comptoir quand elle est prête.", zh: "请等待您的订单号被叫出。准备好后在柜台取货。" },
  "Create an account to collect your points!": { es: "¡Crea una cuenta para recoger tus puntos!", fr: "Créez un compte pour collecter vos points!", zh: "创建帐户以收集您的积分！" },
  "Sign in to claim your points": { es: "Inicia sesión para reclamar tus puntos", fr: "Connectez-vous pour réclamer vos points", zh: "登录以领取您的积分" },
  "Email": { es: "Correo Electrónico", fr: "E-mail", zh: "电子邮件" },
  "Password": { es: "Contraseña", fr: "Mot de passe", zh: "密码" },
  "Sign In": { es: "Iniciar Sesión", fr: "Se Connecter", zh: "登录" },
  "Or sign in with Google": { es: "O inicia sesión con Google", fr: "Ou connectez-vous avec Google", zh: "或使用Google登录" },
  "Account created! You earned points!": { es: "¡Cuenta creada! ¡Ganaste puntos!", fr: "Compte créé! Vous avez gagné des points!", zh: "帐户已创建！您赚得积分！" },
  "Welcome back! You earned points!": { es: "¡Bienvenido de nuevo! ¡Ganaste puntos!", fr: "Bon retour! Vous avez gagné des points!", zh: "欢迎回来！您赚得积分！" },
  "Signing in...": { es: "Iniciando sesión...", fr: "Connexion...", zh: "登录中..." },
  "Login failed. Please try again.": { es: "Error al iniciar sesión. Inténtalo de nuevo.", fr: "Échec de la connexion. Veuillez réessayer.", zh: "登录失败。请重试。" },
  "points": { es: "puntos", fr: "points", zh: "积分" },
  "Total Points": { es: "Puntos Totales", fr: "Points Totaux", zh: "总积分" },
  "Don't have an account?": { es: "¿No tienes una cuenta?", fr: "Vous n'avez pas de compte?", zh: "还没有帐户？" },
  "Create Account": { es: "Crear Cuenta", fr: "Créer un Compte", zh: "创建帐户" },
  "Sign up for a rewards account to earn points with every purchase": { es: "Regístrate para obtener una cuenta de recompensas y ganar puntos con cada compra", fr: "Inscrivez-vous pour un compte de récompenses et gagnez des points à chaque achat", zh: "注册奖励帐户，每次购买都可赚取积分" },
  "Full Name": { es: "Nombre Completo", fr: "Nom Complet", zh: "全名" },
  "Enter your full name": { es: "Ingresa tu nombre completo", fr: "Entrez votre nom complet", zh: "输入您的全名" },
  "Enter your email": { es: "Ingresa tu correo electrónico", fr: "Entrez votre e-mail", zh: "输入您的电子邮件" },
  "Enter password (min 8 characters)": { es: "Ingresa la contraseña (mín. 8 caracteres)", fr: "Entrez le mot de passe (min 8 caractères)", zh: "输入密码（最少8个字符）" },
  "Confirm Password": { es: "Confirmar Contraseña", fr: "Confirmer le Mot de Passe", zh: "确认密码" },
  "Re-enter your password": { es: "Vuelve a ingresar tu contraseña", fr: "Ressaisissez votre mot de passe", zh: "重新输入您的密码" },
  "Creating...": { es: "Creando...", fr: "Création...", zh: "创建中..." },
  "Already have an account?": { es: "¿Ya tienes una cuenta?", fr: "Vous avez déjà un compte?", zh: "已经有帐户了？" },
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

interface SuccessSheetProps {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  orderId?: number;
  estimatedTime: number;
  customerName?: string;
  pointsEarned?: number;
}

export function SuccessSheet({ open, onClose, orderNumber, orderId, estimatedTime, customerName, pointsEarned }: SuccessSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const { customer, setCustomer, updatePoints } = useCustomer();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [claimedPoints, setClaimedPoints] = useState(0);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);

  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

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
      let successText = `${orderConfirmed} ${orderNum}. ${estimatedText}`;

      if (!customerName && pointsEarned) {
        const loginPrompt = translateDynamicString("Create an account to collect your points!", currentLang);
        successText += `. ${loginPrompt}`;
      }

      speak(successText, true, currentLang);
    }
  }, [open, textToSpeechEnabled, orderNumber, estimatedTime, customerName, pointsEarned, speak, currentLang]);

  // Handle TTS double-click pattern
  const handleTTSClick = (id: string, text: string, action: () => void) => {
    if (!textToSpeechEnabled) {
      action();
      return;
    }

    const count = (clickCountRef.current[id] || 0) + 1;
    clickCountRef.current[id] = count;

    if (clickTimeoutRef.current[id]) {
      clearTimeout(clickTimeoutRef.current[id]);
    }

    if (count === 1) {
      speak(text, false, currentLang);
      clickTimeoutRef.current[id] = setTimeout(() => {
        clickCountRef.current[id] = 0;
      }, 500);
    } else if (count === 2) {
      clickCountRef.current[id] = 0;
      action();
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!email || !password) {
      setLoginError("Please enter email and password");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/customer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Update customer context
      setCustomer(data.customer);

      // Claim points if orderId is available
      if (orderId) {
        await claimPoints(data.customer);
      } else {
        setLoginSuccess(true);
        if (textToSpeechEnabled) {
          speak(translateDynamicString("Account created! You earned points!", currentLang), true, currentLang);
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      setLoginError(translateDynamicString("Login failed. Please try again.", currentLang));
      if (textToSpeechEnabled) {
        speak(translateDynamicString("Login failed. Please try again.", currentLang), true, currentLang);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignIn = () => {
    const width = 500;
    const height = 600;
    const left = window.innerWidth / 2 - width / 2;
    const top = window.innerHeight / 2 - height / 2;

    const popup = window.open(
      `${API_BASE_URL}/api/customer/login/google`,
      "googleSignIn",
      `width=${width},height=${height},top=${top},left=${left}`
    );

    const checkPopup = setInterval(async () => {
      if (popup?.closed) {
        clearInterval(checkPopup);

        // Check if login was successful
        try {
          const response = await fetch(`${API_BASE_URL}/api/customer/me`, {
            credentials: "include",
          });

          if (response.ok) {
            const data = await response.json();
            setCustomer(data);

            // Claim points if orderId is available
            if (orderId) {
              await claimPoints(data);
            } else {
              setLoginSuccess(true);
              if (textToSpeechEnabled) {
                speak(translateDynamicString("Welcome back! You earned points!", currentLang), true, currentLang);
              }
            }
          }
        } catch (error) {
          console.error("Error checking login status:", error);
        }
      }
    }, 500);
  };

  const claimPoints = async (customerData: any) => {
    if (!orderId) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/order/${orderId}/claim-points`, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to claim points");
      }

      setClaimedPoints(data.points_earned);
      updatePoints(data.total_points);
      setLoginSuccess(true);

      const successMessage = translateDynamicString("Account created! You earned points!", currentLang)
        .replace("points", `${data.points_earned} ${translateDynamicString("points", currentLang)}`);

      if (textToSpeechEnabled) {
        speak(successMessage, true, currentLang);
      }
    } catch (error) {
      console.error("Error claiming points:", error);
      setLoginSuccess(true); // Still show success since login worked
    }
  };

  return (
    <Sheet open={open} onOpenChange={() => {}}>
      <SheetContent
        side="right"
        className={`${sheetClasses} w-full h-full max-w-none p-0 flex flex-col overflow-hidden`}
        fullPage
      >
        <SheetTitle className="sr-only">{translateDynamicString("Order Confirmed", currentLang)}</SheetTitle>
        <SheetDescription className="sr-only">
          {translateDynamicString("Your order has been confirmed and will be ready in minutes", currentLang)}
        </SheetDescription>

        <div className="border-b p-4">
          <div className="flex items-center justify-center">
            <img src={pandaLogo} alt="Panda Express" className="w-32 h-auto object-contain mx-auto" />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
          <div className="max-w-4xl w-full">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Left Column - Order Info */}
              <div className="text-center lg:text-left space-y-4">
                {/* Success Icon */}
                <div className="w-24 h-24 mx-auto lg:mx-0 mb-4 rounded-full bg-green-100 flex items-center justify-center shadow-lg">
                  <Check className="w-14 h-14 text-green-600" strokeWidth={3} />
                </div>

                <h2 className="text-3xl font-bold">{translateDynamicString("Order Confirmed!", currentLang)}</h2>

                {loginSuccess ? (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString("Account created! You earned points!", currentLang).replace("points", `${claimedPoints || pointsEarned || 0} ${translateDynamicString("points", currentLang)}`)}
                    {customer && (
                      <span className="block mt-1 font-semibold">
                        {translateDynamicString("Total Points", currentLang)}: {customer.points}
                      </span>
                    )}
                  </p>
                ) : customerName && pointsEarned !== undefined ? (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString("Thank you, for your order. You earned points!", currentLang).replace("Thank you,", `Thank you, ${customerName}`).replace("points", `${pointsEarned} ${translateDynamicString("points", currentLang)}`)}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString("Thank you for your order. You could have earned points by signing in!", currentLang).replace("points", `${pointsEarned || 0} ${translateDynamicString("points", currentLang)}`)}
                  </p>
                )}

                {/* Order Number Card */}
                <Card className="p-6">
                  <p className="text-muted-foreground mb-2 text-sm">{translateDynamicString("Order Number", currentLang)}</p>
                  <h1 className="text-5xl font-bold tracking-wider mb-4">#{orderNumber}</h1>
                  <div className="flex items-center justify-center lg:justify-start gap-2 text-base">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                    <span className="font-medium">{translateDynamicString("Estimated time", currentLang)}: {estimatedTime} {translateDynamicString("minutes", currentLang)}</span>
                  </div>
                </Card>

                {/* Pickup Instructions */}
                <Card className="p-4 bg-muted border-0">
                  <h4 className="mb-2 text-base font-semibold">{translateDynamicString("Pickup Instructions", currentLang)}</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {translateDynamicString("Please wait for your order number to be called. Pick up your order at the counter when ready.", currentLang)}
                  </p>
                </Card>
              </div>

              {/* Right Column - Login Section */}

              {!customerName && !loginSuccess && pointsEarned && (
                <div className="flex items-center">
                  <Card className="p-6 w-full border-2 border-green-200 bg-green-50">
                    <h3 className="text-xl font-bold mb-3 text-green-800 text-center">
                      {translateDynamicString("Create an account to collect your points!", currentLang).replace("points", `${pointsEarned} ${translateDynamicString("points", currentLang)}`)}
                    </h3>
                    <p className="text-muted-foreground text-sm mb-4 text-center">
                      {translateDynamicString("Sign in to claim your points", currentLang)}
                    </p>

                    <form onSubmit={handleLogin} className="space-y-3">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder={translateDynamicString("Email", currentLang)}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-12 pl-12 text-base"
                          disabled={isLoggingIn}
                        />
                      </div>

                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="password"
                          placeholder={translateDynamicString("Password", currentLang)}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="h-12 pl-12 text-base"
                          disabled={isLoggingIn}
                        />
                      </div>

                      {loginError && (
                        <p className="text-red-600 text-xs">{loginError}</p>
                      )}

                      <Button
                        type="submit"
                        className="w-full h-12 text-base"
                        disabled={isLoggingIn}
                        onClick={(e) => {
                          e.preventDefault();
                          handleTTSClick("sign-in-btn", translateDynamicString("Sign In", currentLang), () => handleLogin());
                        }}
                      >
                        {isLoggingIn ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {translateDynamicString("Signing in...", currentLang)}
                          </>
                        ) : (
                          translateDynamicString("Sign In", currentLang)
                        )}
                      </Button>

                      <div className="relative my-4">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t"></div>
                        </div>
                        <div className="relative flex justify-center text-xs">
                          <span className="bg-green-50 px-2 text-muted-foreground">
                            {translateDynamicString("Or sign in with Google", currentLang)}
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-12 text-base"
                        disabled={isLoggingIn}
                        onClick={() => handleTTSClick("google-btn", translateDynamicString("Or sign in with Google", currentLang), handleGoogleSignIn)}
                      >
                        <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                          <path
                            fill="currentColor"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="currentColor"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="currentColor"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="currentColor"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                        Google
                      </Button>

                      <div className="text-center mt-3 text-sm">
                        <span className="text-muted-foreground">{translateDynamicString("Don't have an account?", currentLang)}</span>{" "}
                        <button
                          type="button"
                          onClick={() => setShowRegisterDialog(true)}
                          className="text-[#C8102E] hover:underline font-medium"
                          disabled={isLoggingIn}
                        >
                          {translateDynamicString("Create Account", currentLang)}
                        </button>
                      </div>
                    </form>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </SheetContent>

      <CustomerRegistrationDialog
        open={showRegisterDialog}
        onOpenChange={setShowRegisterDialog}
        onSuccess={async (customer) => {
          setCustomer(customer);
          if (orderId) {
            await claimPoints(customer);
          } else {
            setLoginSuccess(true);
          }
        }}
        translations={{
          title: translateDynamicString("Create Account", currentLang),
          description: translateDynamicString("Sign up for a rewards account to earn points with every purchase", currentLang),
          fullNameLabel: translateDynamicString("Full Name", currentLang),
          fullNamePlaceholder: translateDynamicString("Enter your full name", currentLang),
          emailLabel: translateDynamicString("Email", currentLang),
          emailPlaceholder: translateDynamicString("Enter your email", currentLang),
          passwordLabel: translateDynamicString("Password", currentLang),
          passwordPlaceholder: translateDynamicString("Enter password (min 8 characters)", currentLang),
          confirmPasswordLabel: translateDynamicString("Confirm Password", currentLang),
          confirmPasswordPlaceholder: translateDynamicString("Re-enter your password", currentLang),
          createAccountButton: translateDynamicString("Create Account", currentLang),
          creatingButton: translateDynamicString("Creating...", currentLang),
          haveAccountText: translateDynamicString("Already have an account?", currentLang),
          signInLink: translateDynamicString("Sign In", currentLang),
        }}
      />
    </Sheet>
  );
}
