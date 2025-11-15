import { Card } from "../ui/card";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { Badge } from "../ui/badge";

interface ItemCardProps {
  name: string;
  displayName?: string;
  image: string;
  calories?: number;
  premium?: boolean;
  selected?: boolean;
  onClick: () => void;
}

export function ItemCard({ name, displayName, image, calories, premium, selected, onClick }: ItemCardProps) {
  return (
    <Card
      className={`cursor-pointer transition-all active:scale-95 overflow-hidden min-h-[140px] ${
        selected
          ? 'border-2 border-[#C8102E] shadow-lg'
          : 'border-2 border-transparent hover:border-muted hover:shadow-lg'
      }`}
      onClick={onClick}
    >
      <div className="aspect-square relative overflow-hidden bg-muted">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-cover"
        />
        {premium && (
          <Badge className="absolute top-1 right-1 text-xs bg-destructive text-destructive-foreground px-2 py-0.5">
            +$1.30
          </Badge>
        )}
        {selected && (
          <div className="absolute inset-0 bg-red-500/10 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>
      <div className="p-2 text-center">
        <h4 className="text-sm font-medium line-clamp-2">{displayName || name}</h4>
        {calories && (
          <p className="text-muted-foreground text-xs mt-0.5">{calories} cal</p>
        )}
      </div>
    </Card>
  );
}
