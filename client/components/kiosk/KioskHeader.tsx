/**
 * @fileoverview Kiosk header component with navigation and settings.
 * Displays logo, weather, time, language selector, and accessibility options.
 * @module components/kiosk/KioskHeader
 */

import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Languages, Accessibility, Home, LogOut, Sun, Cloud, CloudRain, Snowflake, CloudSun, CloudFog, Clock } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useCustomer } from "../../contexts/CustomerContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { translatePage } from "../../utils/translate";
import { API_BASE_URL } from "../../config";
import AccessibilityDialog from "./AccessibilityDialog";
import { HomeConfirmationDialog } from "./HomeConfirmationDialog";

/**
 * Props for the KioskHeader component.
 * @interface KioskHeaderProps
 */
interface KioskHeaderProps {
  /** Handler when home button is clicked. */
  onHome?: () => void;
  /** Whether to show the home button. */
  showHomeButton?: boolean;
  /** Whether cart has items (affects home warning). */
  hasCart?: boolean;
}

/** Available language options for the kiosk. */
const availableLanguages = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "zh", label: "中文" },
];

/**
 * Header bar for kiosk experience with language, weather, and accessibility controls.
 *
 * @param {KioskHeaderProps} props - Component props.
 * @returns {JSX.Element} The kiosk header UI.
 */
export function KioskHeader({ onHome, showHomeButton = false, hasCart = false }: KioskHeaderProps) {
  const { customer, logout } = useCustomer();
  const { currentLang, setLanguage } = useLanguage();
  const [showDropdown, setShowDropdown] = useState(false);
  const [weather, setWeather] = useState<{ temperature: number; weathercode: number; location: string } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);
  const [showHomeConfirmation, setShowHomeConfirmation] = useState(false);

  const handleHomeClick = async () => {
    // Reset language to English before going home
    localStorage.setItem("kiosk-language", "en");
    await setLanguage("en");
    if (customer) await logout();
    onHome?.();
  };

  const handleHomeButtonClick = () => {
    // Show confirmation dialog if there's a cart, otherwise go directly home
    if (hasCart) {
      setShowHomeConfirmation(true);
    } else {
      handleHomeClick();
    }
  };

  const handleLanguageSelect = async (langCode: string) => {
    setShowDropdown(false);
    if (langCode === currentLang) return;
    await setLanguage(langCode);
    // Translate page after setting language
    setTimeout(() => {
      translatePage(langCode);
    }, 50);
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

  return (
    <header className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] shadow-lg">
      <div className="px-4 py-3 flex items-center justify-between">
        {/* Left side: logo + home/logout */}
        <div className="flex items-center gap-4">
          {showHomeButton && onHome && (
            <Button
              variant="outline"
              size="default"
              className="h-11 min-w-[44px] gap-2 bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
              onClick={handleHomeButtonClick}
            >
              {customer ? (
                <>
                  <LogOut className="w-4 h-4" />
                  <span data-i18n>Logout</span>
                </>
              ) : (
                <>
                  <Home className="w-4 h-4" />
                  <span data-i18n>Home</span>
                </>
              )}
            </Button>
          )}
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg">
            <img src={pandaLogo} alt="Panda Express" className="w-8 h-8 rounded-full object-cover" />
          </div>
        </div>

        {/* Weather and Time - centered */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4 text-white/95">
          {weather && (
            <div className="flex items-center gap-2">
              {getWeatherIcon(weather.weathercode)}
              <span className="text-lg font-semibold">{Math.round(weather.temperature * 9/5 + 32)}°F</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            <span className="text-lg font-semibold">
              {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        </div>

        {/* Right side: buttons */}
        <div className="relative flex items-center gap-2">

          {/* Language selector */}
          <div className="relative">
            <Button
              variant="ghost"
              size="default"
              className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              <Languages className="w-5 h-5" />
            </Button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-32 bg-white text-black rounded-lg shadow-md z-50">
                {availableLanguages
                  .filter(lang => lang.code !== currentLang)
                  .map(lang => (
                    <button
                      key={lang.code}
                      className="block w-full text-left px-3 py-2 hover:bg-gray-200"
                      onClick={() => handleLanguageSelect(lang.code)}
                    >
                      {lang.label}
                    </button>
                  ))}
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white font-bold text-lg hover:scale-110 transition-transform"
            onClick={() => setShowAccessibilityMenu(true)}
            aria-label="Accessibility options"
          >
            <Accessibility className="w-6 h-6" />
          </Button>

          <AccessibilityDialog
            open={showAccessibilityMenu}
            onClose={() => setShowAccessibilityMenu(false)}
          />
        </div>
      </div>

      <HomeConfirmationDialog
        open={showHomeConfirmation}
        onConfirm={handleHomeClick}
        onCancel={() => setShowHomeConfirmation(false)}
        hasCart={hasCart}
      />
    </header>
  );
}
