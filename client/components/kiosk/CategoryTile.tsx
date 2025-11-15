import { Card } from "../ui/card";
import { ImageWithFallback } from "../figma/ImageWithFallback";

interface CategoryTileProps {
  name: string;
  description: string;
  image: string;
  onClick: () => void;
}

export function CategoryTile({ name, description, image, onClick }: CategoryTileProps) {
  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-all hover:scale-105 active:scale-95 overflow-hidden border-2 hover:border-[#C8102E] min-h-[160px]"
      onClick={onClick}
    >
      <div className="aspect-video relative overflow-hidden bg-muted">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-3 text-center">
        <h3 className="mb-1 text-base font-medium" data-i18n>{name}</h3>
        <p className="text-muted-foreground text-sm" data-i18n>{description}</p>
      </div>
    </Card>
  );
}
