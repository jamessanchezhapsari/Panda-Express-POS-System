import { Button } from "../ui/button";
import { HelpCircle, Languages, Accessibility, Home, LogOut, Clock } from "lucide-react";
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
    <>
      <header className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] py-4 md:py-6 px-4 md:px-8 shadow-2xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 md:gap-6 min-w-0 flex-1">
            {showHomeButton && onHome && (
              <button
                onClick={handleHomeClick}
                className="group relative h-12 md:h-14 px-4 md:px-6 bg-white/10 hover:bg-white/20 rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 border-2 border-white/30 flex items-center gap-2 md:gap-3 shrink-0"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                <div className="relative flex items-center gap-2 md:gap-3">
                  {customer ? (
                    <>
                      <LogOut className="w-4 h-4 md:w-5 md:h-5 text-white" />
                      <span className="text-white font-medium text-sm md:text-lg hidden sm:inline">Logout</span>
                    </>
                  ) : (
                    <>
                      <Home className="w-4 h-4 md:w-5 md:h-5 text-white" />
                      <span className="text-white font-medium text-sm md:text-lg hidden sm:inline">Home</span>
                    </>
                  )}
                </div>
              </button>
            )}

            <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-full flex items-center justify-center shadow-xl shrink-0">
              <img src={pandaLogo} alt="Panda Express" className="w-9 h-9 md:w-12 md:h-12 rounded-full object-cover" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-white text-2xl md:text-4xl lg:text-5xl tracking-tight font-bold truncate">PANDA EXPRESS</h1>
              <p className="text-white/90 text-xs md:text-base mt-0.5 md:mt-1 hidden sm:block">The Original Orange Chicken</p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-3 text-white/90 mr-2">
              <Clock className="w-4 h-4 md:w-5 md:h-5" />
              <span className="text-base md:text-xl font-medium">
                {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>

            <button
              onClick={onHelp}
              className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <HelpCircle className="w-5 h-5 md:w-6 md:h-6 text-white" />
            </button>
            <button
              className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <Languages className="w-5 h-5 md:w-6 md:h-6 text-white" />
            </button>
            <button
              className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <Accessibility className="w-5 h-5 md:w-6 md:h-6 text-white" />
            </button>
          </div>
        </div>
      </header>
      <div className="h-1 md:h-2 bg-gradient-to-r from-[#C8102E] via-red-500 to-[#C8102E]" />
    </>
  );
}
