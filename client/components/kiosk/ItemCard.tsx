import { Card } from "../ui/card";
import { ImageWithFallback } from "../figma/ImageWithFallback";

interface ItemCardProps {
  name: string;
  displayName?: string;
  image: string;
  calories?: number;
  premium?: boolean;
  selected?: boolean;
  price?: number;
  onClick: () => void;
}

const PREMIUM_LABEL = "+$1.30";

export function ItemCard({ name, displayName, image, calories, premium, selected, price, onClick }: ItemCardProps) {
  return (
    <Card
      className={`cursor-pointer transition-all active:scale-95 overflow-hidden min-h-[160px] p-4 rounded-lg relative flex flex-col gap-2 ${
        selected
          ? 'border-2 border-primary bg-primary/10 shadow-sm'
          : 'border-2 border-border hover:border-muted hover:shadow-lg'
      }`}
      onClick={onClick}
    >
      {/* small top-right selected indicator like cashier layout */}
      {selected && (
        <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center z-10">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      <div className="min-h-[36px] flex items-center justify-center text-center relative">
        {premium && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-semibold px-3 py-1 rounded-full shadow">
            {PREMIUM_LABEL}
          </div>
        )}
        <h4 className="text-sm font-medium leading-tight line-clamp-2">
          {displayName || name}
        </h4>
      </div>

      <div className="flex-1 w-full h-28 flex items-start justify-center overflow-hidden bg-white rounded">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-contain object-top"
        />
      </div>

      {typeof price === 'number' && (
        <p className="text-primary text-sm text-center">${price.toFixed(2)}</p>
      )}
      {calories && (
        <p className="text-muted-foreground text-xs text-center">{calories} cal</p>
      )}
    </Card>
  );
}
