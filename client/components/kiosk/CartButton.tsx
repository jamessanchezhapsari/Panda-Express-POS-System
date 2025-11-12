import { Button } from "../ui/button";
import { ShoppingCart } from "lucide-react";
import { Badge } from "../ui/badge";

interface CartButtonProps {
  itemCount: number;
  total: number;
  onClick: () => void;
}

export function CartButton({ itemCount, total, onClick }: CartButtonProps) {
  if (itemCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent border-t-2 border-gray-200 backdrop-blur-sm z-50">
      <button 
        className="group relative w-full h-20 bg-gradient-to-r from-[#C8102E] to-[#A00E25] rounded-2xl overflow-hidden shadow-[0_10px_40px_rgba(200,16,46,0.4)] hover:shadow-[0_20px_60px_rgba(200,16,46,0.6)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] border-2 border-white/20"
        onClick={onClick}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
        <div className="relative h-full flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">View Cart</span>
          </div>
          <div className="flex items-center gap-4">
            <Badge className="bg-white text-[#C8102E] text-xl font-bold px-4 py-2 rounded-full">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </Badge>
            <span className="text-3xl font-bold text-white">${total.toFixed(2)}</span>
          </div>
        </div>
      </button>
    </div>
  );
}

