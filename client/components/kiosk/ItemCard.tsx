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
  showSelectedBadge?: boolean;
  price?: number;
  onClick: () => void;
}

export function ItemCard({ name, displayName, image, calories, premium, selected, showSelectedBadge = true, price, onClick }: ItemCardProps) {
  return (
    <Card
      className={`cursor-pointer transition-all active:scale-95 overflow-hidden min-h-[140px] p-4 rounded-lg relative ${
        selected
          ? 'border-2 border-primary bg-primary/10 shadow-sm'
          : 'border-2 border-border hover:border-muted hover:shadow-lg'
      }`}
      onClick={onClick}
    >
      {/* small top-right selected indicator like cashier layout */}
      {selected && showSelectedBadge && (
        <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center z-10">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      <div className="w-full h-28 mb-2 flex items-start justify-center overflow-hidden bg-white rounded">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-contain object-top"
        />
      </div>

      <div className="text-center pt-1">
        <h4 className="text-sm font-medium line-clamp-2">{displayName || name}</h4>
        {typeof price === 'number' && (
          <p className="text-primary text-sm mt-0.5">${price.toFixed(2)}</p>
        )}
        {calories && (
          <p className="text-muted-foreground text-xs mt-0.5">{calories} cal</p>
        )}
        {/* premium badge placed under name to match cashier combo builder */}
        {premium && (
          <div className="flex justify-center mt-2">
            <Badge className="text-xs">+${1.30.toFixed(2)}</Badge>
          </div>
        )}
      </div>
    </Card>
  );
}
