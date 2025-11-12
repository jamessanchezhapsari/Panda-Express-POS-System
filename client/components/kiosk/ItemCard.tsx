import { Card } from "../ui/card";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { Badge } from "../ui/badge";

interface ItemCardProps {
  name: string;
  image: string;
  calories?: number;
  premium?: boolean;
  selected?: boolean;
  onClick: () => void;
}

export function ItemCard({ name, image, calories, premium, selected, onClick }: ItemCardProps) {
  return (
    <Card 
      className={`group cursor-pointer transition-all duration-300 active:scale-95 overflow-hidden min-h-[200px] border-2 ${
        selected 
          ? 'border-[#C8102E] shadow-[0_10px_40px_rgba(200,16,46,0.3)] scale-[1.02]' 
          : 'border-gray-200 hover:border-gray-300 hover:shadow-lg hover:scale-[1.02]'
      }`}
      onClick={onClick}
    >
      <div className="aspect-square relative overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50">
        <ImageWithFallback
          src={image}
          alt={name}
          className={`w-full h-full object-cover transition-transform duration-300 ${selected ? 'scale-110' : 'group-hover:scale-110'}`}
        />
        {premium && (
          <Badge className="absolute top-3 right-3 bg-[#C8102E] text-white px-3 py-1 text-base font-bold shadow-lg">
            +$1.30
          </Badge>
        )}
        {selected && (
          <div className="absolute inset-0 bg-[#C8102E]/20 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-[#C8102E] flex items-center justify-center shadow-xl animate-in zoom-in duration-300">
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 text-center bg-white">
        <h4 className="text-lg font-bold text-gray-900 line-clamp-2">{name}</h4>
        {calories && (
          <p className="text-gray-600 text-sm font-medium mt-1">{calories} cal</p>
        )}
      </div>
    </Card>
  );
}

