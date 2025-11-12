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
      <header className="relative bg-gradient-to-r from-[#C8102E] to-[#A00E25] py-6 px-8 shadow-2xl">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            {showHomeButton && onHome && (
              <button
                onClick={handleHomeClick}
                className="group relative h-14 px-6 bg-white/10 hover:bg-white/20 rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 border-2 border-white/30 flex items-center gap-3"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                <div className="relative flex items-center gap-3">
                  {customer ? (
                    <>
                      <LogOut className="w-5 h-5 text-white" />
                      <span className="text-white font-medium text-lg">Logout</span>
                    </>
                  ) : (
                    <>
                      <Home className="w-5 h-5 text-white" />
                      <span className="text-white font-medium text-lg">Home</span>
                    </>
                  )}
                </div>
              </button>
            )}
            
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl">
              <img src={pandaLogo} alt="Panda Express" className="w-12 h-12 rounded-full object-cover" />
            </div>

            <div>
              <h1 className="text-white text-5xl tracking-tight font-bold">PANDA EXPRESS</h1>
              <p className="text-white/90 text-base mt-1">The Original Orange Chicken</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-white/90 mr-4">
              <Clock className="w-5 h-5" />
              <span className="text-xl font-medium">
                {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            
            <button 
              onClick={onHelp}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <HelpCircle className="w-6 h-6 text-white" />
            </button>
            <button 
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <Languages className="w-6 h-6 text-white" />
            </button>
            <button 
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 hover:scale-110"
            >
              <Accessibility className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>
      </header>
      <div className="h-2 bg-gradient-to-r from-[#C8102E] via-red-500 to-[#C8102E]" />
    </>
  );
}

