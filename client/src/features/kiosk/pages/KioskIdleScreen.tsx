/**
 * @fileoverview Kiosk idle screen with hero carousel and rewards entry.
 * Handles language/accessibility controls, seasonal promos, and sign-in/register flows.
 * @module features/kiosk/pages/KioskIdleScreen
 */

import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { Globe, Accessibility, Gift, ChevronRight, Award, Clock, Sun, Cloud, CloudRain, Snowflake, CloudSun, CloudFog, ShieldCheck } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import pandaLogo from "../../../../assets/panda-logo.svg";
import { useCustomer } from "../../../../contexts/CustomerContext";
import { useLanguage } from "../../../../contexts/LanguageContext";
import { useAccessibility } from "../../../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../../../contexts/TextToSpeechContext";
import { useTTSButton } from "../../../../hooks/useTTSButton";
import { API_ENDPOINTS, API_BASE_URL } from "../../../../config";
import { authFetch, setAuthToken } from "../../../../utils/authFetch";
import { translatePage, getTranslatedText as translateText } from "../../../../utils/translate";
import { getMenuItemImage } from "../../../../utils/menuImages";
import AccessibilityDialog from "@/components/kiosk/AccessibilityDialog";
import { QRLoginDialog } from "@/components/kiosk/QRLoginDialog";
import { CustomerRegistrationDialog } from "@/components/CustomerRegistrationDialog";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const BUILD_TIME_GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ?? null;

declare global {
  interface Window {
    google: any;
  }
}

/**
 * Kiosk idle/home screen for the self-service flow.
 * Shows rotating hero imagery, seasonal promotions, and entry points to ordering or rewards.
 *
 * @returns {JSX.Element} The kiosk idle experience.
 */
export function KioskIdleScreen() {
  const dishes = [
    {
      src: "https://beyond-meat-cms-production.s3.us-west-2.amazonaws.com/7c76934d-828c-4e94-9e0b-deba9f7caa44.jpeg",
      alt: "Orange Chicken",
      description: "Our signature dish"
    },
    {
      src : "https://assets3.thrillist.com/v1/image/2833218/1584x1056/scale;webp=auto;jpeg_quality=60.jpg",
      //src: "https://savortheflavour.com/wp-content/uploads/2023/05/Panda-Express-Broccoli-Beef-Finals-1200-4.jpg",
      alt: "Broccoli Beef",
      description: "Classic favorite",
      position: "center 10%"
    },
    {
      src: "https://www.favfamilyrecipes.com/wp-content/uploads/2024/05/Panda-Express-Chow-Mein-with-tongs.jpg",
      //src: "https://bellyfull.net/wp-content/uploads/2022/08/Chow-Mein-blog-4.jpg",
      alt: "Chow Mein",
      description: "Fresh & savory",
    },
    {
      src: "https://images.squarespace-cdn.com/content/v1/60174adfdff4fa32d6ac7988/1613069822419-KRYFYKFJIMEATLO14826/27.Kung%2BPao%2BChicken%2BPanda.still0.jpg?format=2500w",
      //src: "https://thegirlonbloor.com/wp-content/uploads/2019/08/Panda-Express-Kung-Pao-Chicken-14.jpg",
      alt: "Kung Pao Chicken",
      description: "Bold & spicy",
    },
    {
      src: "https://www.mashed.com/img/gallery/why-you-should-never-order-beijing-beef-at-panda-express/intro-1610702761.jpg",
      alt: "Beijing Beef",
      description: "Sweet & tangy",
      position: "center"
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);
  const [openSignIn, setOpenSignIn] = useState(false);
  const [openRegister, setOpenRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showQRLogin, setShowQRLogin] = useState(false);
  const [limitedTimeItems, setLimitedTimeItems] = useState<Array<{ id: number; name: string; category: string; price: number; is_seasonal: boolean }>>([]);
  const [currentLimitedTimeIndex, setCurrentLimitedTimeIndex] = useState(0);
  const [googleClientId, setGoogleClientId] = useState<string | null>(
    BUILD_TIME_GOOGLE_CLIENT_ID
  );

  // Seasonal item modal state
  const [showSeasonalModal, setShowSeasonalModal] = useState(false);
  const [showEntreeChoiceModal, setShowEntreeChoiceModal] = useState(false);
  const [selectedSeasonalItem, setSelectedSeasonalItem] = useState<{ id: number; name: string; category: string; price: number; is_seasonal: boolean } | null>(null);

  // Track click state for language buttons with TTS
  const languageClickCountRef = useRef<Record<string, number>>({});
  const languageClickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  const accessibilityResetTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { kioskId } = useParams<{ kioskId?: string }>();
  const { customer, setCustomer } = useCustomer();
  const { currentLang, setLanguage } = useLanguage();

  // Build the order path based on whether we have a kiosk ID
  const orderPath = kioskId ? `/kiosk/${kioskId}/order` : "/kiosk/order";
  const {
    highContrast,
    colorBlindMode,
    textSize,
    resetToDefaults: resetAccessibility
  } = useAccessibility();
  const { textToSpeechEnabled, speak, resetToDefaults: resetTTS } = useTextToSpeech();

  const handleStartOrder = useCallback(() => {
    navigate(orderPath);
  }, [navigate, orderPath]);

  const startOrderHandler = useTTSButton(handleStartOrder, "Start Order");

  const handleEarnPointsClick = useCallback(() => {
    if (customer) {
      navigate(orderPath);
    } else {
      setOpenSignIn(true);
    }
  }, [customer, navigate, orderPath]);

  const earnPointsText = customer
    ? `Welcome, ${customer.full_name.split(" ")[0]}! Ready to order?`
    : "Earn Points - Panda Rewards";
  const earnPointsHandler = useTTSButton(handleEarnPointsClick, earnPointsText);

  // TTS translations for seasonal features
  const ttsTranslations: Record<string, Record<string, string>> = {
    "Yes, I'm Hungry!": {
      es: "¡Sí, tengo hambre!",
      fr: "Oui, j'ai faim!",
      zh: "是的，我饿了！"
    },
    "Maybe Later": {
      es: "Quizás más tarde",
      fr: "Peut-être plus tard",
      zh: "稍后再说"
    },
    "Add to a Bowl. 1 Side plus 1 Entree combo": {
      es: "Agregar a un Bowl. Combo de 1 acompañamiento más 1 entrada",
      fr: "Ajouter à un Bowl. 1 accompagnement plus 1 entrée",
      zh: "添加到碗。1份配菜加1份主菜套餐"
    },
    "À La Carte. Individual entree serving": {
      es: "A la carta. Porción individual de entrada",
      fr: "À la carte. Portion individuelle",
      zh: "单点。单份主菜"
    },
    "Cancel": {
      es: "Cancelar",
      fr: "Annuler",
      zh: "取消"
    },
    "Limited time offer": {
      es: "Oferta por tiempo limitado",
      fr: "Offre à durée limitée",
      zh: "限时优惠"
    },
    "Tap to add to your order": {
      es: "Toca para agregar a tu pedido",
      fr: "Appuyez pour ajouter à votre commande",
      zh: "点击添加到您的订单"
    },
    "New! Try our limited time": {
      es: "¡Nuevo! Prueba nuestro tiempo limitado",
      fr: "Nouveau! Essayez notre offre limitée",
      zh: "新品！尝试我们的限时"
    }
  };

  // Translated seasonal item names (fetched from API when language changes)
  const [translatedSeasonalNames, setTranslatedSeasonalNames] = useState<Record<string, string>>({});

  const getTranslatedProductName = useCallback((name: string): string => {
    if (currentLang === "en") return name;
    return translatedSeasonalNames[name] || name;
  }, [currentLang, translatedSeasonalNames]);

  const getTTSText = useCallback((key: string): string => {
    if (currentLang === "en") return key;
    return ttsTranslations[key]?.[currentLang] || key;
  }, [currentLang]);

  // Seasonal banner TTS handler
  const handleSeasonalBannerClick = useCallback(() => {
    const currentItem = limitedTimeItems[currentLimitedTimeIndex];
    if (currentItem) {
      setSelectedSeasonalItem(currentItem);
      setShowSeasonalModal(true);
    }
  }, [limitedTimeItems, currentLimitedTimeIndex]);

  const seasonalBannerText = limitedTimeItems[currentLimitedTimeIndex]
    ? `${getTTSText("New! Try our limited time")} ${getTranslatedProductName(limitedTimeItems[currentLimitedTimeIndex].name)}. ${getTTSText("Tap to add to your order")}!`
    : getTTSText("Limited time offer");
  const seasonalBannerHandler = useTTSButton(handleSeasonalBannerClick, seasonalBannerText);

  // Seasonal modal button handlers
  const handleYesHungry = useCallback(() => {
    if (!selectedSeasonalItem) return;
    setShowSeasonalModal(false);
    if (selectedSeasonalItem.category === "entree") {
      setShowEntreeChoiceModal(true);
    } else {
      navigate(orderPath, {
        state: {
          seasonalItem: selectedSeasonalItem,
          openSheet: "quickadd",
          quickAddCategory: selectedSeasonalItem.category === "appetizer" ? "appetizers" : selectedSeasonalItem.category + "s"
        }
      });
    }
  }, [selectedSeasonalItem, navigate, orderPath]);
  const yesHungryHandler = useTTSButton(handleYesHungry, getTTSText("Yes, I'm Hungry!"));

  const handleMaybeLater = useCallback(() => {
    setShowSeasonalModal(false);
    setSelectedSeasonalItem(null);
  }, []);
  const maybeLaterHandler = useTTSButton(handleMaybeLater, getTTSText("Maybe Later"));

  // Entree choice modal handlers
  const handleAddToBowl = useCallback(() => {
    if (!selectedSeasonalItem) return;
    setShowEntreeChoiceModal(false);
    setSelectedSeasonalItem(null);
    navigate(orderPath, {
      state: {
        seasonalItem: selectedSeasonalItem,
        openSheet: "combo",
        comboType: "bowl",
        prePopulateEntree: true
      }
    });
  }, [selectedSeasonalItem, navigate, orderPath]);
  const addToBowlHandler = useTTSButton(handleAddToBowl, getTTSText("Add to a Bowl. 1 Side plus 1 Entree combo"));

  const handleALaCarte = useCallback(() => {
    if (!selectedSeasonalItem) return;
    setShowEntreeChoiceModal(false);
    setSelectedSeasonalItem(null);
    navigate(orderPath, {
      state: {
        seasonalItem: selectedSeasonalItem,
        openSheet: "quickadd",
        quickAddCategory: "entrees"
      }
    });
  }, [selectedSeasonalItem, navigate, orderPath]);
  const aLaCarteHandler = useTTSButton(handleALaCarte, getTTSText("À La Carte. Individual entree serving"));

  const handleCancelEntreeChoice = useCallback(() => {
    setShowEntreeChoiceModal(false);
    setSelectedSeasonalItem(null);
  }, []);
  const cancelEntreeChoiceHandler = useTTSButton(handleCancelEntreeChoice, getTTSText("Cancel"));

  const hasRedirected = useRef(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);
  const styleGoogleButton = () => {
    if (!googleBtnRef.current) return;
    const button = googleBtnRef.current.querySelector<HTMLDivElement>(
      "div[role=button]"
    );
    if (!button) return;

    button.style.width = "100%";
    button.style.height = "64px";
    button.style.borderRadius = "9999px";
    button.style.boxShadow = "none";
    button.style.border = "2px solid #d4d4d8";
  };

  const handleGoogleLogin = async (response: any) => {
    const credential = response.credential;

    const r = await fetch(`${BASE}/api/customer/login/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ credential }),
    });

    if (!r.ok) {
      setErrMsg("Google login failed");
      return;
    }

    const data = await r.json();
    setCustomer(data.customer);
    navigate(orderPath);
  };

  const [weather, setWeather] = useState<{ temperature: number; weathercode: number; location: string } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Helper function for translating text
  const getTranslatedText = (key: string): string => {
    const translations: Record<string, Record<string, string>> = {
      "Email": { es: "Correo Electrónico", fr: "Email", zh: "电子邮件" },
      "Password": { es: "Contraseña", fr: "Mot de Passe", zh: "密码" },
      "Invalid email or password": { es: "Correo electrónico o contraseña inválidos", fr: "Email ou mot de passe invalide", zh: "无效的电子邮件或密码" }
    };
    if (currentLang === "en") return key;
    return translations[key]?.[currentLang] || key;
  };

  const textSizeLabelTranslations: Record<string, Record<string, string>> = {
    "Normal": { es: "Normal", fr: "Normal", zh: "正常" },
    "Large": { es: "Grande", fr: "Grand", zh: "大号" },
    "Extra Large": { es: "Extra Grande", fr: "Très Grand", zh: "特大号" }
  };

  const getTextSizeLabel = (label: string) => {
    if (currentLang === "en") return label;
    return textSizeLabelTranslations[label]?.[currentLang] || label;
  };

  // Fetch weather data
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/weather`);
        if (response.ok) {
          const data = await response.json();
          setWeather(data);
        }
      } catch (error) {
        console.error('Failed to fetch weather:', error);
      }
    };
    fetchWeather();
    const interval = setInterval(fetchWeather, 600000); // Update every 10 minutes
    return () => clearInterval(interval);
  }, []);

  // Fetch limited time items
  useEffect(() => {
    const fetchLimitedTimeItems = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/kiosk/limited-time`);
        if (response.ok) {
          const data = await response.json();
          setLimitedTimeItems(data);
        }
      } catch (error) {
        console.error('Failed to fetch limited time items:', error);
      }
    };
    fetchLimitedTimeItems();
  }, []);

  // Cycle through limited time items every 10 seconds if there are multiple
  useEffect(() => {
    if (limitedTimeItems.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentLimitedTimeIndex((prev) => (prev + 1) % limitedTimeItems.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [limitedTimeItems.length]);

  // Fetch translations for seasonal item names when language changes
  useEffect(() => {
    if (currentLang === "en" || limitedTimeItems.length === 0) {
      setTranslatedSeasonalNames({});
      return;
    }

    const translateSeasonalNames = async () => {
      const translations: Record<string, string> = {};
      for (const item of limitedTimeItems) {
        const translated = await translateText(item.name, currentLang);
        translations[item.name] = translated;
      }
      setTranslatedSeasonalNames(translations);
    };

    translateSeasonalNames();
  }, [currentLang, limitedTimeItems]);

  // Update time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const getWeatherIcon = (code: number) => {
    const iconClass = "w-5 h-5";
    if (code === 0) return <Sun className={iconClass} />;
    if (code >= 1 && code <= 3) return <CloudSun className={iconClass} />;
    if (code >= 45 && code <= 48) return <CloudFog className={iconClass} />;
    if (code >= 51 && code <= 67) return <CloudRain className={iconClass} />;
    if (code >= 71 && code <= 86) return <Snowflake className={iconClass} />;
    return <Sun className={iconClass} />;
  };

  useEffect(() => {
    // Only redirect once when customer is detected and we haven't redirected yet
    const kioskBasePath = kioskId ? `/kiosk/${kioskId}` : '/kiosk';
    if (customer && !hasRedirected.current && location.pathname === kioskBasePath) {
      hasRedirected.current = true;
      navigate(orderPath, { replace: true });
    } else if (!customer) {
      hasRedirected.current = false;
    }
  }, [customer, navigate, location.pathname, kioskId, orderPath]);

  // Fetch Google client ID at runtime if it wasn't embedded at build time
  useEffect(() => {
    if (googleClientId) return;

    let cancelled = false;
    const fetchClientId = async () => {
      try {
        const res = await fetch(`${BASE}/api/customer/google-client-id`);
        if (!res.ok) {
          console.error("Failed to fetch Google client ID");
          return;
        }
        const data = await res.json();
        if (!cancelled && data?.clientId) {
          setGoogleClientId(data.clientId);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Unable to load Google client ID", err);
        }
      }
    };

    fetchClientId();
    return () => {
      cancelled = true;
    };
  }, [googleClientId]);

  /// google login
  useEffect(() => {
    if (!googleClientId) return;

    const interval = setInterval(() => {
      // wait for Google library
      const google = window.google;
      if (google && googleBtnRef.current) {
        google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleLogin,
        });

        google.accounts.id.renderButton(
          googleBtnRef.current,
          { theme: "outline", size: "large", shape: "pill" }
        );
        styleGoogleButton();

        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [openSignIn, googleClientId]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % dishes.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [dishes.length]);

  // Handle language selection (unified reset timer in useEffect handles inactivity)
  const handleLanguageSelect = async (langCode: string, langLabel: string) => {
    if (langCode === currentLang) return;

    // If TTS is disabled, change language immediately
    if (!textToSpeechEnabled) {
      setShowLanguageMenu(false);
      await setLanguage(langCode);
      return;
    }

    const itemKey = `lang-${langCode}`;
    const currentCount = languageClickCountRef.current[itemKey] || 0;
    languageClickCountRef.current[itemKey] = currentCount + 1;

    if (currentCount === 0) {
      console.log(`[KioskIdleScreen] Speaking language: "${langLabel}" in ${langCode}`);
      speak(langLabel, true, langCode);

      if (languageClickTimeoutRef.current[itemKey]) {
        clearTimeout(languageClickTimeoutRef.current[itemKey]);
      }

      languageClickTimeoutRef.current[itemKey] = setTimeout(() => {
        languageClickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (currentCount === 1) {
      if (languageClickTimeoutRef.current[itemKey]) {
        clearTimeout(languageClickTimeoutRef.current[itemKey]);
      }
      languageClickCountRef.current[itemKey] = 0;

      setShowLanguageMenu(false);
      await setLanguage(langCode);
    }
  };

  // Reset ALL features (language, accessibility, TTS) after 30 seconds of inactivity
  // This is a unified timer - if ANY feature is enabled, inactivity resets ALL features
  useEffect(() => {
    const hasAccessibilityEnabled = highContrast || colorBlindMode || textSize > 0;
    const hasNonEnglishLanguage = currentLang !== "en";
    const hasAnyFeatureEnabled = hasAccessibilityEnabled || hasNonEnglishLanguage || textToSpeechEnabled;

    // If no features are enabled, clear any existing timeout and don't set a new one
    if (!hasAnyFeatureEnabled) {
      if (accessibilityResetTimeoutRef.current) {
        clearTimeout(accessibilityResetTimeoutRef.current);
        accessibilityResetTimeoutRef.current = null;
      }
      return;
    }

    const resetAllFeatures = () => {
      if (currentLang !== "en") {
        setLanguage("en");
      }
      resetAccessibility();
      resetTTS();
      // Close any open modals
      setShowSeasonalModal(false);
      setShowEntreeChoiceModal(false);
    };

    const handleInteraction = () => {
      if (accessibilityResetTimeoutRef.current) {
        clearTimeout(accessibilityResetTimeoutRef.current);
      }

      accessibilityResetTimeoutRef.current = setTimeout(() => {
        resetAllFeatures();
      }, 30000);
    };

    // Start the timer immediately
    handleInteraction();

    // Reset timer on any user interaction
    document.addEventListener("click", handleInteraction);
    document.addEventListener("touchstart", handleInteraction);
    document.addEventListener("keydown", handleInteraction);

    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, [currentLang, setLanguage, highContrast, colorBlindMode, textSize, textToSpeechEnabled, resetAccessibility, resetTTS]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (accessibilityResetTimeoutRef.current) {
        clearTimeout(accessibilityResetTimeoutRef.current);
      }
    };
  }, []);

  // Translate when language changes (for static text)
  useEffect(() => {
    if (currentLang !== "en") {
      // Translate immediately when language changes
      translatePage(currentLang);
    }
  }, [currentLang]);

  // Translate modals when they open
  useEffect(() => {
    if (currentLang !== "en" && (showAccessibilityMenu || openSignIn || showLanguageMenu || showSeasonalModal || showEntreeChoiceModal)) {
      // Use longer delay to ensure modal DOM is fully rendered
      setTimeout(() => {
        translatePage(currentLang);
      }, 100);
    }
  }, [showAccessibilityMenu, openSignIn, showLanguageMenu, showSeasonalModal, showEntreeChoiceModal, currentLang]);

  return (
    <div className={`kiosk min-h-screen bg-white flex flex-col relative overflow-hidden ${highContrast ? 'high-contrast' : ''} ${colorBlindMode ? 'color-blind' : ''} text-size-${textSize}`}>
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-red-50 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-red-50 rounded-full blur-[100px]" />
      </div>

      <header className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] py-3 px-8 shadow-2xl">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-xl">
              <ImageWithFallback
                src={pandaLogo}
                alt="Panda Express Logo"
                className="w-12 h-12 rounded-full object-cover"
              />
            </div>

            <div>
              <h1 className="text-white text-4xl tracking-tight">PANDA EXPRESS</h1>
              <p className="text-white/90 text-sm mt-0.5">Have You Eaten Yet?</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-white/95">
            {weather && (
              <div className="flex items-center gap-2">
                {getWeatherIcon(weather.weathercode)}
                <span className="text-lg font-semibold">{Math.round(weather.temperature * 9/5 + 32)}°F</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span className="text-2xl font-semibold">
                {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative flex-1 flex items-center px-8 py-4">
        <div className="w-full max-w-[1600px] mx-auto grid grid-cols-2 gap-8 items-center">
          {/* Left Half - Featured Carousel */}
          <div className="relative">
            {limitedTimeItems.length > 0 && (
              <div className="w-full mb-3">
                <button
                  onClick={seasonalBannerHandler}
                  className="w-full bg-gradient-to-r from-red-50 to-red-100/50 border-l-4 border-[#C8102E] rounded-xl px-4 py-2 flex items-center justify-between shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Award className="w-6 h-6 text-[#C8102E] group-hover:scale-110 transition-transform" />
                    <div className="text-left">
                      <p className="text-black text-base"><span data-i18n>New! Try our limited time</span> {getTranslatedProductName(limitedTimeItems[currentLimitedTimeIndex].name)}</p>
                      <p className="text-neutral-600 text-xs" data-i18n>Tap to add to your order!</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-white text-sm px-4 py-1 bg-[#C8102E] rounded-full whitespace-nowrap group-hover:bg-[#A00E25] transition-colors" data-i18n>Limited Time</span>
                    {limitedTimeItems.length > 1 && (
                      <span className="text-[#C8102E] text-xs font-semibold">({currentLimitedTimeIndex + 1}/{limitedTimeItems.length})</span>
                    )}
                    <ChevronRight className="w-5 h-5 text-[#C8102E] group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              </div>
            )}

            <div className="aspect-[4/3] rounded-3xl overflow-hidden relative bg-black border-4 border-[#C8102E]/30 shadow-[0_0_60px_rgba(200,16,46,0.3)]">
              {dishes.map((dish, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 transition-opacity duration-1000 ${
                    index === currentIndex ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <ImageWithFallback
                    src={dish.src}
                    alt={dish.alt}
                    className="w-full h-full object-cover object-center scale-[1.6]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#C8102E]/40 via-transparent to-transparent" />

                  <div className="absolute bottom-0 left-0 p-6">
                    <div className="inline-block bg-[#C8102E] text-white px-3 py-1 rounded-full mb-2">
                      <p className="text-xs tracking-wider uppercase" data-i18n>{dish.description}</p>
                    </div>
                    <h2 className="text-white text-4xl tracking-tight drop-shadow-2xl" data-i18n>{dish.alt}</h2>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-1.5 mt-2">
              {dishes.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`h-1 rounded-full transition-all duration-500 ${
                    index === currentIndex ? "w-6 bg-[#C8102E]" : "w-3 bg-neutral-300 hover:bg-neutral-400"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Right Half - Action Buttons */}
          <div className="flex flex-col gap-4 h-full justify-center">
            <button
              onClick={startOrderHandler}
              className="group relative w-full h-32 bg-gradient-to-r from-[#C8102E] to-[#A00E25] rounded-3xl overflow-hidden shadow-[0_10px_40px_rgba(200,16,46,0.4)] hover:shadow-[0_20px_60px_rgba(200,16,46,0.6)] transition-all duration-300 hover:scale-[1.02] border-4 border-white/20"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
              <div className="relative h-full flex items-center justify-between px-8">
                <div className="flex flex-col items-start gap-1">
                  <span className="text-4xl text-white tracking-tight drop-shadow-lg" data-i18n>Start Order</span>
                  <span className="text-base text-white/90" data-i18n>Continue without logging in</span>
                </div>
                <ChevronRight className="w-14 h-14 text-white group-hover:translate-x-3 transition-all duration-300" />
              </div>
            </button>

            <button
              onClick={earnPointsHandler}
              className="group relative w-full h-32 bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 rounded-3xl overflow-hidden shadow-[0_10px_40px_rgba(217,119,6,0.4)] hover:shadow-[0_20px_60px_rgba(217,119,6,0.6)] transition-all duration-300 hover:scale-[1.02] border-4 border-amber-400/30"
            >
              <div className="absolute inset-0 opacity-30">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse" />
                <div className="absolute bottom-0 left-0 w-40 h-40 bg-orange-700 rounded-full blur-3xl" />
              </div>

              <div className="relative h-full flex items-center justify-between px-8">
                <div className="flex items-center gap-4">
                  <div className="bg-white/30 backdrop-blur-sm rounded-full p-4 group-hover:scale-110 transition-transform duration-300 shadow-2xl">
                    <Gift className="w-10 h-10 text-white drop-shadow-lg" />
                  </div>
                  <div className="text-left">
                    <div className="text-white text-3xl mb-1 tracking-tight drop-shadow-lg" data-i18n>{customer ? `Welcome, ${customer.full_name.split(" ")[0]}!` : "Earn Points"}</div>
                    <div className="text-white text-sm" data-i18n>{customer ? "Ready to order?" : "Panda Rewards - Scan or Enter Code"}</div>
                  </div>
                </div>
              </div>
            </button>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                className="group relative h-24 bg-gradient-to-br from-neutral-900 to-black rounded-2xl flex items-center justify-center gap-3 transition-all duration-300 hover:scale-[1.02] shadow-xl hover:shadow-2xl overflow-hidden border-2 border-neutral-800"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#C8102E]/0 via-[#C8102E]/10 to-[#C8102E]/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                <div className="relative flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#C8102E] rounded-full flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Globe className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-white text-xl" data-i18n>Language</div>
                    <div className="text-white/60 group-hover:text-white/80 transition-colors text-sm" data-i18n>{currentLang === "en" ? "English" : currentLang === "es" ? "Español" : currentLang === "fr" ? "Français" : "中文"}</div>
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  if (textToSpeechEnabled) {
                    speak("Accessibility Options");
                  }
                  setShowAccessibilityMenu(!showAccessibilityMenu);
                }}
                className="group relative h-24 bg-gradient-to-br from-neutral-900 to-black rounded-2xl flex items-center justify-center gap-3 transition-all duration-300 hover:scale-[1.02] shadow-xl hover:shadow-2xl overflow-hidden border-2 border-neutral-800"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#C8102E]/0 via-[#C8102E]/10 to-[#C8102E]/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                <div className="relative flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#C8102E] rounded-full flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Accessibility className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-white text-xl" data-i18n>Accessibility</div>
                    <div className="text-white/60 group-hover:text-white/80 transition-colors text-sm" data-i18n>Options</div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] py-3 mt-4 border-t-2 border-white/10">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between px-8">
          <p className="text-white text-base" data-i18n>Touch screen to begin your order</p>
          <p className="text-white/80 text-sm" data-i18n>Available: Dine In • Takeout</p>
        </div>
      </footer>

      <AccessibilityDialog
        open={showAccessibilityMenu}
        onClose={() => setShowAccessibilityMenu(false)}
      />

      {showLanguageMenu && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowLanguageMenu(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-2xl w-full mx-8 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-4xl font-bold text-black mb-6" data-i18n>Select Language</h2>

            <div className="space-y-4">
              {[
                { code: "en", label: "English" },
                { code: "es", label: "Español" },
                { code: "fr", label: "Français" },
                { code: "zh", label: "中文" },
              ].map(lang => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageSelect(lang.code, lang.label)}
                  disabled={lang.code === currentLang}
                  className={`w-full bg-gradient-to-r rounded-2xl p-6 text-left hover:scale-[1.02] transition-all ${
                    lang.code === currentLang
                      ? "from-[#C8102E] to-[#A00E25] text-white cursor-default opacity-75"
                      : "from-neutral-900 to-black text-white hover:from-neutral-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold">{lang.label}</div>
                    {lang.code === currentLang && <span className="text-2xl">✓</span>}
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowLanguageMenu(false)}
              className="w-full mt-6 bg-[#C8102E] text-white rounded-2xl p-6 text-2xl font-bold hover:scale-[1.02] transition-all" data-i18n
            >
              Close
            </button>
          </div>
        </div>
      )}

      {openSignIn && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white w-[420px] rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="text-2xl font-bold" data-i18n>Sign in</div>
            </div>
            <input
              className="w-full border rounded-lg p-3 mb-3"
              placeholder={getTranslatedText("Email")}
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="off"
            />
            <input
              className="w-full border rounded-lg p-3 mb-3"
              placeholder={getTranslatedText("Password")}
              type="password"
              value={pwd}
              onChange={e => setPwd(e.target.value)}
              autoComplete="new-password"
            />

            <div className="mb-6 grid grid-cols-2 gap-3">
              <button
                className="inline-flex items-center justify-center gap-2 h-11 px-3 rounded-lg border border-[#C8102E]/30 text-[#C8102E] text-sm font-semibold hover:bg-[#C8102E]/8 transition"
                onClick={() => setShowQRLogin(true)}
              >
                <ShieldCheck className="w-4 h-4" />
                <span data-i18n>Sign in with QR</span>
              </button>
              <div className="relative h-11">
                {/* Hidden actual Google render target */}
                <div
                  ref={googleBtnRef}
                  className="absolute inset-0 opacity-0"
                  aria-label="Sign in with Google"
                ></div>
                {/* Custom styled trigger that clicks the rendered Google button */}
                <button
                  type="button"
                  className="w-full h-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C8102E]/30 text-[#C8102E] bg-white text-sm font-semibold hover:bg-[#C8102E]/8 transition"
                  onClick={() => {
                    const target = googleBtnRef.current?.querySelector('button, div[role="button"]') as HTMLElement | null;
                    if (target) {
                      target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
                    } else {
                      googleBtnRef.current?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
                    }
                  }}
                >
                  <img
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                    alt="Google"
                    className="w-5 h-5"
                  />
                  <span data-i18n>Sign in with Google</span>
                </button>
              </div>
            </div>

            {errMsg && <div className="text-red-600 mb-2">{getTranslatedText(errMsg)}</div>}
            <div className="flex justify-end gap-2">
              <button className="px-4 py-2 rounded-lg bg-neutral-200" onClick={() => setOpenSignIn(false)} data-i18n>Cancel</button>
              <button
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white"
                onClick={async () => {
                  try {
                    setErrMsg("");
                    const r = await authFetch(API_ENDPOINTS.CUSTOMER.LOGIN, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ email, password: pwd }),
                    });
                    if (!r.ok) throw new Error();
                    const data = await r.json();
                    if (data.token) {
                      setAuthToken(data.token);
                    }
                    setCustomer(data.customer);
                    setOpenSignIn(false);
                    setEmail("");
                    setPwd("");
                    navigate(orderPath);
                  } catch {
                    setErrMsg("Invalid email or password");
                  }
                }}
                data-i18n
              >
                Sign in
              </button>
            </div>
            <div className="text-center mt-4 text-sm">
              <span className="text-gray-600" data-i18n>Don't have an account?</span>{" "}
              <button
                type="button"
                onClick={() => {
                  setOpenSignIn(false);
                  setOpenRegister(true);
                  setErrMsg("");
                  setEmail("");
                  setPwd("");
                }}
                className="text-[#C8102E] hover:underline font-medium"
                data-i18n
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      )}

      <CustomerRegistrationDialog
        open={openRegister}
        onOpenChange={setOpenRegister}
        onSuccess={(customer) => {
          setCustomer(customer);
          navigate(orderPath);
        }}
        onSwitchToLogin={() => {
          setOpenRegister(false);
          setOpenSignIn(true);
        }}
        translations={{
          title: getTranslatedText("Create Account"),
          description: getTranslatedText("Sign up for a rewards account to earn points with every purchase"),
          fullNameLabel: getTranslatedText("Full Name"),
          fullNamePlaceholder: getTranslatedText("Enter your full name"),
          emailLabel: getTranslatedText("Email"),
          emailPlaceholder: getTranslatedText("Enter your email"),
          passwordLabel: getTranslatedText("Password"),
          passwordPlaceholder: getTranslatedText("Enter password (min 8 characters)"),
          confirmPasswordLabel: getTranslatedText("Confirm Password"),
          confirmPasswordPlaceholder: getTranslatedText("Re-enter your password"),
          createAccountButton: getTranslatedText("Create Account"),
          creatingButton: getTranslatedText("Creating..."),
          haveAccountText: getTranslatedText("Already have an account?"),
          signInLink: getTranslatedText("Sign In"),
        }}
      />

      <QRLoginDialog
        open={showQRLogin}
        onClose={() => setShowQRLogin(false)}
        kioskId={kioskId ?? null}
      />

      {/* Seasonal Item Modal - "Would you like to try X?" */}
      {showSeasonalModal && selectedSeasonalItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowSeasonalModal(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="w-36 h-36 rounded-full mx-auto mb-4 shadow-lg overflow-hidden bg-white border-4 border-[#C8102E] flex items-center justify-center p-2">
                <img
                  src={getMenuItemImage(selectedSeasonalItem.name, selectedSeasonalItem.category)}
                  alt={selectedSeasonalItem.name}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <h2 className="text-3xl font-bold text-black mb-2" data-i18n>Limited Time Offer!</h2>
              <p className="text-xl text-gray-700">
                <span data-i18n>Would you like to try our</span> <span className="font-bold text-[#C8102E]">{getTranslatedProductName(selectedSeasonalItem.name)}</span>?
              </p>
              <p className="text-lg text-gray-500 mt-2">${Number(selectedSeasonalItem.price).toFixed(2)}</p>
            </div>

            <div className="space-y-3">
              <button
                onClick={yesHungryHandler}
                className="w-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] text-white rounded-2xl p-5 text-xl font-bold hover:scale-[1.02] transition-all shadow-lg"
                data-i18n
              >
                Yes, I'm Hungry! 🍽️
              </button>
              <button
                onClick={maybeLaterHandler}
                className="w-full bg-neutral-100 text-neutral-700 rounded-2xl p-5 text-xl font-medium hover:bg-neutral-200 transition-all"
                data-i18n
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Entree Choice Modal - "Add to Bowl or À La Carte?" */}
      {showEntreeChoiceModal && selectedSeasonalItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowEntreeChoiceModal(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-black mb-2" data-i18n>How would you like it?</h2>
              <p className="text-lg text-gray-600">
                <span data-i18n>Add</span> <span className="font-bold text-[#C8102E]">{getTranslatedProductName(selectedSeasonalItem.name)}</span> <span data-i18n>to your order</span>
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={addToBowlHandler}
                className="w-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] text-white rounded-2xl p-5 hover:scale-[1.02] transition-all shadow-lg"
              >
                <div className="text-xl font-bold" data-i18n>Add to a Bowl</div>
                <div className="text-sm text-white/80 mt-1" data-i18n>1 Side + 1 Entree combo</div>
              </button>
              <button
                onClick={aLaCarteHandler}
                className="w-full bg-gradient-to-br from-neutral-900 to-black text-white rounded-2xl p-5 hover:scale-[1.02] transition-all shadow-lg"
              >
                <div className="text-xl font-bold" data-i18n>À La Carte</div>
                <div className="text-sm text-white/70 mt-1" data-i18n>Individual entree serving</div>
              </button>
              <button
                onClick={cancelEntreeChoiceHandler}
                className="w-full bg-neutral-100 text-neutral-700 rounded-2xl p-4 text-lg font-medium hover:bg-neutral-200 transition-all"
                data-i18n
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
