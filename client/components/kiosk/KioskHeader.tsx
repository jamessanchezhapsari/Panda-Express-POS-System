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
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {showHomeButton && onHome && (
            <Button 
              variant="outline" 
              size="lg"
              className="h-14 min-w-[56px] gap-2"
              onClick={handleHomeClick}
            >
              {customer ? (
                <>
                  <LogOut className="w-5 h-5" />
                  Logout
                </>
              ) : (
                <>
                  <Home className="w-5 h-5" />
                  Home
                </>
              )}
            </Button>
          )}
          <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="lg"
            className="h-14 min-w-[56px]"
            onClick={onHelp}
          >
            <HelpCircle className="w-6 h-6" />
          </Button>
          <Button 
            variant="ghost" 
            size="lg"
            className="h-14 min-w-[56px]"
          >
            <Languages className="w-6 h-6" />
          </Button>
          <Button 
            variant="ghost" 
            size="lg"
            className="h-14 min-w-[56px]"
          >
            <Accessibility className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </header>
  );
}

