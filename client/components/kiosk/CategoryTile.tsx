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
      className="group cursor-pointer transition-all duration-300 hover:scale-[1.03] active:scale-95 overflow-hidden border-2 border-gray-200 hover:border-[#C8102E] hover:shadow-[0_8px_30px_rgba(200,16,46,0.2)] h-full"
      onClick={onClick}
    >
      <div className="aspect-square relative overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
      <div className="p-4 text-center bg-white">
        <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1 line-clamp-1">{name}</h3>
        <p className="text-gray-600 text-sm md:text-base font-medium line-clamp-1">{description}</p>
      </div>
    </Card>
  );
}
