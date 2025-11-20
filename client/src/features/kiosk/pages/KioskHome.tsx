import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { Globe, Accessibility, Gift, ChevronRight, Award, Clock, Sun, Cloud, CloudRain, Snowflake, CloudSun, CloudFog } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import pandaLogo from "../../../../assets/panda-logo.svg";
import { useCustomer } from "../../../../contexts/CustomerContext";
import { useLanguage } from "../../../../contexts/LanguageContext";
import { useAccessibility } from "../../../../contexts/AccessibilityContext";
import { API_ENDPOINTS, API_BASE_URL } from "../../../../config";
import { translatePage } from "../../../../utils/translate";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

declare global {
  interface Window {
    google: any;
  }
}

export function KioskHome() {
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
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showLocationPermission, setShowLocationPermission] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { customer, setCustomer } = useCustomer();
  const { currentLang, setLanguage } = useLanguage();
  const {
    highContrast,
    setHighContrast,
    colorBlindMode,
    setColorBlindMode,
    textSize,
    setTextSize,
    textSizeLabels,
    maxTextSize
  } = useAccessibility();
  const hasRedirected = useRef(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);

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
    navigate("/kiosk/order");
  };

  const languageResetTimeoutRef = useRef<NodeJS.Timeout | null>(null);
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

  // Show location permission modal only once on first load
  useEffect(() => {
    const hasAskedForLocation = localStorage.getItem('locationPermissionAsked');
    if (!hasAskedForLocation) {
      setShowLocationPermission(true);
    }
  }, []);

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
    if (customer && !hasRedirected.current && location.pathname === '/kiosk') {
      hasRedirected.current = true;
      navigate("/kiosk/order", { replace: true });
    } else if (!customer) {
      hasRedirected.current = false;
    }
  }, [customer, navigate, location.pathname]);

  /// google login
  useEffect(() => {
    const interval = setInterval(() => {
      // wait for Google library
      const google = window.google;
      if (google && googleBtnRef.current) {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleLogin,
        });

        google.accounts.id.renderButton(
          googleBtnRef.current,
          { theme: "outline", size: "large", shape: "pill" }
        );

        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [openSignIn]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % dishes.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [dishes.length]);

  // Handle language reset after 20 seconds of inactivity
  const handleLanguageSelect = async (langCode: string) => {
    setShowLanguageMenu(false);
    if (langCode === currentLang) return;
    await setLanguage(langCode);

    // Clear any previous timeout
    if (languageResetTimeoutRef.current) {
      clearTimeout(languageResetTimeoutRef.current);
    }

    // If language is not English, set timeout to reset to English after 20 seconds
    if (langCode !== "en") {
      languageResetTimeoutRef.current = setTimeout(async () => {
        await setLanguage("en");
      }, 20000); // 20 seconds
    }
  };

  // Reset language timer on user interaction (only when non-English language is selected)
  useEffect(() => {
    if (currentLang === "en") {
      // Don't need to monitor interactions when English is selected
      if (languageResetTimeoutRef.current) {
        clearTimeout(languageResetTimeoutRef.current);
        languageResetTimeoutRef.current = null;
      }
      return;
    }

    const handleInteraction = () => {
      // Clear existing timeout
      if (languageResetTimeoutRef.current) {
        clearTimeout(languageResetTimeoutRef.current);
      }

      // Set new timeout for 20 seconds
      languageResetTimeoutRef.current = setTimeout(() => {
        setLanguage("en");
      }, 20000);
    };

    // Start the timer
    handleInteraction();

    // Listen for clicks anywhere on the page
    document.addEventListener("click", handleInteraction);
    document.addEventListener("touchstart", handleInteraction);
    document.addEventListener("keydown", handleInteraction);

    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, [currentLang, setLanguage]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (languageResetTimeoutRef.current) {
        clearTimeout(languageResetTimeoutRef.current);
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
    if (currentLang !== "en" && (showAccessibilityMenu || openSignIn || showLanguageMenu)) {
      // Use longer delay to ensure modal DOM is fully rendered
      setTimeout(() => {
        translatePage(currentLang);
      }, 100);
    }
  }, [showAccessibilityMenu, openSignIn, showLanguageMenu, currentLang]);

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
            <div className="w-full mb-3">
              <div className="bg-gradient-to-r from-red-50 to-red-100/50 border-l-4 border-[#C8102E] rounded-xl px-4 py-2 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-3">
                  <Award className="w-6 h-6 text-[#C8102E]" />
                  <div>
                    <p className="text-black text-base" data-i18n>New! Try our limited time Beijing Beef</p>
                    <p className="text-neutral-600 text-xs" data-i18n>Available for a limited time only</p>
                  </div>
                </div>
                <span className="text-white text-sm px-4 py-1 bg-[#C8102E] rounded-full whitespace-nowrap" data-i18n>Limited Time</span>
              </div>
            </div>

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
                    className="w-full h-full object-cover scale-105"
                    style={
                      index === 2
                        ? { objectPosition: '50% 5%', transform: 'translateY(-13%)' }
                        : undefined
                    }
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
              onClick={() => navigate("/kiosk/order")}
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
              onClick={() => {
                if (customer) {
                  navigate("/kiosk/order");
                } else {
                  setOpenSignIn(true);
                }
              }}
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
                onClick={() => setShowAccessibilityMenu(!showAccessibilityMenu)}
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

      {showAccessibilityMenu && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowAccessibilityMenu(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-2xl w-full mx-8 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-4xl font-bold text-black mb-6" data-i18n>Accessibility Options</h2>

            <div className="space-y-4">
              <button
                onClick={() => setHighContrast(!highContrast)}
                className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold" data-i18n>High Contrast Mode</div>
                    <div className="text-white/70" data-i18n>Better visibility for low vision</div>
                  </div>
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${highContrast ? 'bg-green-500' : 'bg-neutral-600'}`}>
                    <span className="text-2xl">{highContrast ? '✓' : '○'}</span>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setColorBlindMode(!colorBlindMode)}
                className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold" data-i18n>Color Blind Mode</div>
                    <div className="text-white/70" data-i18n>Adjusted colors for color blindness</div>
                  </div>
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${colorBlindMode ? 'bg-green-500' : 'bg-neutral-600'}`}>
                    <span className="text-2xl">{colorBlindMode ? '✓' : '○'}</span>
                  </div>
                </div>
              </button>

              <div
                className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold" data-i18n>Text Size</div>
                    <div className="text-white/70" data-i18n>Increase text size for readability</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTextSize(Math.max(0, textSize - 1))}
                      disabled={textSize === 0}
                      className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors"
                      aria-label="Decrease text size"
                    >
                      <span className="text-4xl font-mono">-</span>
                    </button>
                    <div className="w-32 text-center text-xl font-bold" data-i18n>{getTextSizeLabel(textSizeLabels[textSize])}</div>
                    <button
                      onClick={() => setTextSize(Math.min(maxTextSize, textSize + 1))}
                      disabled={textSize === maxTextSize}
                      className="w-16 h-16 rounded-full flex items-center justify-center bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-500 transition-colors"
                      aria-label="Increase text size"
                    >
                      <span className="text-4xl font-mono">+</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowAccessibilityMenu(false)}
              className="w-full mt-6 bg-[#C8102E] text-white rounded-2xl p-6 text-2xl font-bold hover:scale-[1.02] transition-all" data-i18n
            >
              Close
            </button>
          </div>
        </div>
      )}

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
                  onClick={() => handleLanguageSelect(lang.code)}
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
          <div className="bg-white w-[380px] rounded-2xl p-6">
            <div className="text-2xl font-bold mb-4" data-i18n>Sign in</div>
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

            <div className="mb-6">
              <div
                ref={googleBtnRef}
                className="inline-flex items-center justify-center w-full rounded-md border-2 border-neutral-300 p-1 focus-within:ring-2 focus-within:ring-[#C8102E]"
                aria-label="Sign in with Google"
              ></div>
            </div>

            {errMsg && <div className="text-red-600 mb-2">{errMsg}</div>}
            {errMsg && <div className="text-red-600 mb-2">{getTranslatedText(errMsg)}</div>}
            <div className="flex justify-end gap-2">
              <button className="px-4 py-2 rounded-lg bg-neutral-200" onClick={() => setOpenSignIn(false)} data-i18n>Cancel</button>
              <button
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white"
                onClick={async () => {
                  try {
                    setErrMsg("");
                    const r = await fetch(API_ENDPOINTS.CUSTOMER.LOGIN, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ email, password: pwd }),
                    });
                    if (!r.ok) throw new Error();
                    const data = await r.json();
                    setCustomer(data.customer);
                    setOpenSignIn(false);
                    setEmail("");
                    setPwd("");
                    navigate("/kiosk/order");
                  } catch {
                    setErrMsg("Invalid email or password");
                  }
                }}
                data-i18n
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      )}

      {showLocationPermission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150]">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-8 shadow-2xl">
            <h2 className="text-4xl font-bold text-black mb-4">Weather Settings</h2>
            <p className="text-lg text-gray-700 mb-8">
              Would you like to show weather for this kiosk's location, or for your current device location?
            </p>

            <div className="space-y-3">
              <button
                onClick={() => {
                  localStorage.setItem('locationPermissionAsked', 'true');
                  localStorage.setItem('useDeviceLocation', 'false');
                  setShowLocationPermission(false);
                }}
                className="w-full bg-gradient-to-r from-neutral-900 to-black text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all shadow-lg font-semibold text-lg"
              >
                📍 Use College Station Location
              </button>

              <button
                onClick={() => {
                  localStorage.setItem('locationPermissionAsked', 'true');
                  localStorage.setItem('useDeviceLocation', 'true');
                  setShowLocationPermission(false);
                  // Trigger geolocation - browser will handle permission popup
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      (position) => {
                        console.log('Location acquired:', position.coords);
                        window.location.reload(); // Reload to get weather for new location
                      },
                      (error) => {
                        console.error('Location error:', error);
                        // Fall back to default if user denies
                        localStorage.setItem('useDeviceLocation', 'false');
                      }
                    );
                  }
                }}
                className="w-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] text-white rounded-2xl p-6 text-left hover:scale-[1.02] transition-all shadow-lg font-semibold text-lg"
              >
                🌍 Use My Device Location
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-6 text-center">
              This setting will be saved and won't be asked again.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
