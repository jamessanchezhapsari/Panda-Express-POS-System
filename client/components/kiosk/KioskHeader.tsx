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
    <header className="border-b bg-card">
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showHomeButton && onHome && (
            <Button
              variant="outline"
              size="default"
              className="h-11 min-w-[44px] gap-2"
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
          <img src={pandaLogo} alt="Panda Express" className="h-10 w-auto" />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px]"
            onClick={onHelp}
          >
            <HelpCircle className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px]"
          >
            <Languages className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="default"
            className="h-11 min-w-[44px]"
          >
            <Accessibility className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
