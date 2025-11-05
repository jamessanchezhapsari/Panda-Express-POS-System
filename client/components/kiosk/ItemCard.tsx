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
      className={`cursor-pointer transition-all active:scale-95 overflow-hidden min-h-[180px] ${
        selected 
          ? 'border-2 border-primary shadow-lg' 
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
          <Badge className="absolute top-2 right-2 bg-destructive text-destructive-foreground">
            +$1.30
          </Badge>
        )}
        {selected && (
          <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
              <svg className="w-8 h-8 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>
      <div className="p-3 text-center">
        <h4 className="text-[16px] line-clamp-2">{name}</h4>
        {calories && (
          <p className="text-muted-foreground text-[14px] mt-1">{calories} cal</p>
        )}
      </div>
    </Card>
  );
}

