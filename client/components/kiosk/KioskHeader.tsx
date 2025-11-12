import { Button } from "../ui/button";
import { HelpCircle, Languages, Accessibility, Home, LogOut } from "lucide-react";
import pandaLogo from "../../assets/panda-logo.svg";
import { useCustomer } from "../../contexts/CustomerContext";

interface KioskHeaderProps {
  onHome?: () => void;
  onHelp?: () => void;
  showHomeButton?: boolean;
}

export function KioskHeader({ onHome, onHelp, showHomeButton = false }: KioskHeaderProps) {
  const { customer, logout } = useCustomer();

  const handleHomeClick = async () => {
    if (customer) {
      // If logged in, logout and go back to idle
      await logout();
    }
    onHome?.();
  };

  return (
    <header className="bg-gradient-to-r from-[#C8102E] to-[#A00E25] shadow-lg">
      <div className="px-4 py-3 flex items-center justify-between">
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
                  Logout
                </>
              ) : (
                <>
                  <Home className="w-4 h-4" />
                  Home
                </>
              )}
            </Button>
          )}
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg">
            <img src={pandaLogo} alt="Panda Express" className="w-8 h-8 rounded-full object-cover" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white"
            onClick={onHelp}
          >
            <HelpCircle className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white"
          >
            <Languages className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px] text-white hover:bg-white/20 hover:text-white"
          >
            <Accessibility className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
