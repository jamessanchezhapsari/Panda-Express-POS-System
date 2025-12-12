/**
 * @fileoverview Order success sheet for kiosk checkout completion.
 * Displays order confirmation, pickup instructions, and loyalty sign-in.
 * @module components/kiosk/SuccessSheet
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ScrollArea } from "../ui/scroll-area";
import { Check, Clock, Mail, Lock, Loader2, QrCode } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { useCustomer } from "../../contexts/CustomerContext";
import { API_BASE_URL } from "../../config";
import { setAuthToken } from "../../utils/authFetch";
import { CustomerRegistrationDialog } from "../CustomerRegistrationDialog";
import { QRLoginDialog } from "./QRLoginDialog";

/** Google Client ID from build environment. */
const BUILD_TIME_GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? null;

declare global {
  interface Window {
    google: any;
  }
}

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
  "Sign in to claim your points!": { es: "¡Inicia sesión para reclamar tus puntos!", fr: "Connectez-vous pour réclamer vos points!", zh: "登录以领取您的积分！" },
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
  "Finish": { es: "Finalizar", fr: "Terminer", zh: "完成" },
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
  pointsSpent?: number;
  onLoginActivity?: () => void;
  onLoginFlowComplete?: () => void;
  onFinish?: () => void;
}

export function SuccessSheet({
  open,
  onClose,
  orderNumber,
  orderId,
  estimatedTime,
  customerName,
  pointsEarned,
  pointsSpent,
  onLoginActivity,
  onLoginFlowComplete,
  onFinish
}: SuccessSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const { textToSpeechEnabled, speak } = useTextToSpeech();
  const { customer, setCustomer, updatePoints } = useCustomer();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [isNewAccount, setIsNewAccount] = useState(false);
  const [claimedPoints, setClaimedPoints] = useState(0);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(BUILD_TIME_GOOGLE_CLIENT_ID);
  const [showQRLogin, setShowQRLogin] = useState(false);

  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const notifyLoginActivity = useCallback(() => {
    if (loginSuccess) return;
    onLoginActivity?.();
  }, [loginSuccess, onLoginActivity]);

  const displayName = customer?.full_name?.split(" ")[0] || customerName;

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

    notifyLoginActivity();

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

      if (data.token) {
        setAuthToken(data.token);
      }

      // Update customer context
      setCustomer(data.customer);
      setIsNewAccount(false);

      // Claim points if orderId is available
      if (orderId) {
        await claimPoints(data.customer, false);
      } else {
        setLoginSuccess(true);
        onLoginFlowComplete?.();
        if (textToSpeechEnabled) {
          speak(translateDynamicString("Welcome back! You earned points!", currentLang), true, currentLang);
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

  const handleGoogleLogin = async (response: any) => {
    const credential = response.credential;

    try {
      const r = await fetch(`${API_BASE_URL}/api/customer/login/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential }),
      });

      if (!r.ok) {
        setLoginError("Google login failed");
        return;
      }

      const data = await r.json();
      if (data.token) {
        setAuthToken(data.token);
      }
      setCustomer(data.customer);
      setIsNewAccount(false);

      // Claim points if orderId is available
      if (orderId) {
        await claimPoints(data.customer, false);
      } else {
        setLoginSuccess(true);
        onLoginFlowComplete?.();
        if (textToSpeechEnabled) {
          speak(translateDynamicString("Welcome back! You earned points!", currentLang), true, currentLang);
        }
      }
    } catch (error) {
      console.error("Google login error:", error);
      setLoginError("Google login failed");
    }
  };

  const styleGoogleButton = () => {
    if (!googleBtnRef.current) return;
    const button = googleBtnRef.current.querySelector<HTMLDivElement>(
      "div[role=button]"
    );
    if (!button) return;

    button.style.width = "100%";
    button.style.height = "48px";
    button.style.borderRadius = "0.5rem";
  };


  const claimPoints = async (customerData: any, isNewUser: boolean = false) => {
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

      onLoginFlowComplete?.();

      const baseMessage = isNewUser
        ? "Account created! You earned points!"
        : "Welcome back! You earned points!";

      const successMessage = translateDynamicString(baseMessage, currentLang)
        .replace("points", `${data.points_earned} ${translateDynamicString("points", currentLang)}`);

      if (textToSpeechEnabled) {
        speak(successMessage, true, currentLang);
      }
    } catch (error) {
      console.error("Error claiming points:", error);
      setLoginSuccess(true); // Still show success since login worked
      onLoginFlowComplete?.();
    }
  };

  // Fetch Google Client ID
  useEffect(() => {
    const fetchGoogleClientId = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/customer/google-client-id`);
        if (response.ok) {
          const data = await response.json();
          setGoogleClientId(data.clientId);
        }
      } catch (error) {
        console.error("Failed to fetch Google Client ID:", error);
      }
    };

    if (open && !customerName && !loginSuccess && !googleClientId) {
      fetchGoogleClientId();
    }
  }, [open, customerName, loginSuccess, googleClientId]);

  // Initialize Google Sign-In button
  useEffect(() => {
    if (!googleClientId || !open) return;

    const interval = setInterval(() => {
      const google = (window as any).google;
      if (google && googleBtnRef.current) {
        google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleLogin,
        });

        google.accounts.id.renderButton(
          googleBtnRef.current,
          { theme: "outline", size: "large", shape: "rectangular" }
        );
        styleGoogleButton();

        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [googleClientId, open]);

  useEffect(() => {
    if (!open || !googleClientId) return;

    let cleanup: (() => void) | undefined;

    const tryAttach = () => {
      const button = googleBtnRef.current?.querySelector<HTMLDivElement>(
        "div[role=button]"
      );
      if (!button) return false;

      const handleGoogleClick = () => notifyLoginActivity();
      button.addEventListener("click", handleGoogleClick);
      cleanup = () => button.removeEventListener("click", handleGoogleClick);
      return true;
    };

    const interval = setInterval(() => {
      if (tryAttach()) {
        clearInterval(interval);
      }
    }, 100);

    return () => {
      clearInterval(interval);
      if (cleanup) cleanup();
    };
  }, [open, googleClientId, notifyLoginActivity]);


  const showLoginCard = !customer && !loginSuccess && pointsEarned;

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
          <div className={`max-w-4xl w-full ${!showLoginCard ? "flex flex-col items-center" : ""}`}>
            <div className={`grid grid-cols-1 ${showLoginCard ? "lg:grid-cols-2" : ""} gap-6`}>

              {/* Left Column - Order Info */}
              <div className="text-center lg:text-left space-y-4">
                {/* Success Icon */}
                <div className="w-24 h-24 mx-auto lg:mx-0 mb-4 rounded-full bg-green-100 flex items-center justify-center shadow-lg">
                  <Check className="w-14 h-14 text-green-600" strokeWidth={3} />
                </div>

                <h2 className="text-3xl font-bold">{translateDynamicString("Order Confirmed!", currentLang)}</h2>

                {loginSuccess ? (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString(isNewAccount ? "Account created! You earned points!" : "Welcome back! You earned points!", currentLang).replace("points", `${claimedPoints || pointsEarned || 0} ${translateDynamicString("points", currentLang)}`)}
                    {customer && (
                      <span className="block mt-1 font-semibold">
                        {translateDynamicString("Total Points", currentLang)}: {customer.points}
                      </span>
                    )}
                  </p>
                ) : displayName && pointsEarned !== undefined ? (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString("Thank you, for your order. You earned points!", currentLang).replace("Thank you,", `Thank you, ${displayName}`).replace("points", `${pointsEarned} ${translateDynamicString("points", currentLang)}`)}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-base">
                    {translateDynamicString("Thank you for your order. You could have earned points by signing in!", currentLang).replace("points", `${pointsEarned || 0} ${translateDynamicString("points", currentLang)}`)}
                  </p>
                )}
                {pointsSpent !== undefined && pointsSpent > 0 && (
                  <p className="text-sm text-green-700">
                    Reward applied: used {pointsSpent.toLocaleString()} points for a free bowl.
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

              {showLoginCard && (
                <div className="flex items-center">
                  <Card className="p-6 w-full border-2 border-green-200 bg-green-50">
                    <h3 className="text-xl font-bold mb-4 text-green-800 text-center">
                      {translateDynamicString("Sign in to claim your points!", currentLang).replace("points", `${pointsEarned} ${translateDynamicString("points", currentLang)}`)}
                    </h3>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full mb-4 h-12 text-base border-2 border-[#C8102E] text-[#C8102E] hover:bg-[#C8102E] hover:text-white"
                      onClick={() => {
                        notifyLoginActivity();
                        setShowQRLogin(true);
                      }}
                    >
                      <QrCode className="w-5 h-5 mr-2" />
                      Scan with mobile to sign in
                    </Button>

                    <form onSubmit={handleLogin} className="space-y-3">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder={translateDynamicString("Email", currentLang)}
                          value={email}
                          onFocus={notifyLoginActivity}
                          onChange={(e) => {
                            notifyLoginActivity();
                            setEmail(e.target.value);
                          }}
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
                          onFocus={notifyLoginActivity}
                          onChange={(e) => {
                            notifyLoginActivity();
                            setPassword(e.target.value);
                          }}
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
                          notifyLoginActivity();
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

                      <div
                        ref={googleBtnRef}
                        className="w-full"
                        aria-label="Sign in with Google"
                      ></div>

                      <div className="text-center mt-3 text-sm">
                        <span className="text-muted-foreground">{translateDynamicString("Don't have an account?", currentLang)}</span>{" "}
                        <button
                          type="button"
                          onClick={() => {
                            notifyLoginActivity();
                            setShowRegisterDialog(true);
                          }}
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
            {onFinish && (
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  size="lg"
                  className="min-w-[160px]"
                  onClick={() => handleTTSClick("finish-btn", translateDynamicString("Finish", currentLang), onFinish)}
                >
                  {translateDynamicString("Finish", currentLang)}
                </Button>
              </div>
            )}
          </div>
        </div>
      </SheetContent>

      <CustomerRegistrationDialog
        open={showRegisterDialog}
        onOpenChange={setShowRegisterDialog}
        onSuccess={async (customer) => {
          setCustomer(customer);
          setIsNewAccount(true);
          if (orderId) {
            await claimPoints(customer, true);
          } else {
            setLoginSuccess(true);
            onLoginFlowComplete?.();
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

      <QRLoginDialog
        open={showQRLogin}
        onClose={() => setShowQRLogin(false)}
      />
    </Sheet>
  );
}
