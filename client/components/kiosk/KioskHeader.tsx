import { useState } from "react";
import { Button } from "../ui/button";
import { HelpCircle, Languages, Accessibility, Home, LogOut } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useCustomer } from "../../contexts/CustomerContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { translatePage } from "../../utils/translate";

interface KioskHeaderProps {
  onHome?: () => void;
  onHelp?: () => void;
  onAccessibility?: () => void;
  showHomeButton?: boolean;
}

const availableLanguages = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "zh", label: "中文" },
];

export function KioskHeader({ onHome, onHelp, onAccessibility, showHomeButton = false }: KioskHeaderProps) {
  const { customer, logout } = useCustomer();
  const { currentLang, setLanguage } = useLanguage();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleHomeClick = async () => {
    // Reset language to English before going home
    localStorage.setItem("kiosk-language", "en");
    await setLanguage("en");
    if (customer) await logout();
    onHome?.();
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

  return (
    <header className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] shadow-lg">
      <div className="px-4 py-3 flex items-center justify-between">
        {/* Left side: logo + home/logout */}
        <div className="flex items-center gap-3">
          {showHomeButton && onHome && (
            <Button
              variant="outline"
              size="default"
              className="h-11 min-w-[44px] gap-2 bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
              onClick={handleHomeClick}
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

        {/* Right side: buttons */}
        <div className="relative flex items-center gap-2">
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white"
            onClick={onHelp}
          >
            <HelpCircle className="w-5 h-5" />
          </Button>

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
            onClick={onAccessibility}
            aria-label="Accessibility options"
          >
            <Accessibility className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </header>
  );
}
