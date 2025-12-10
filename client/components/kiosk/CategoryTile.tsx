/**
 * @fileoverview Category tile component for kiosk menu navigation.
 * Displays a clickable tile for combo types and categories.
 * @module components/kiosk/CategoryTile
 */

import { Card } from "../ui/card";
import { ImageWithFallback } from "../ui/image-with-fallback";

/**
 * Props for the CategoryTile component.
 * @interface CategoryTileProps
 */
interface CategoryTileProps {
  /** Category display name. */
  name: string;
  /** Category description. */
  description: string;
  /** Image URL for the category. */
  image: string;
  /** Click handler. */
  onClick: () => void;
}

/**
 * Category tile for kiosk menu navigation.
 * Displays image, name, and description with hover effects.
 *
 * @param {CategoryTileProps} props - Component props.
 * @returns {JSX.Element} The category tile.
 */
export function CategoryTile({ name, description, image, onClick }: CategoryTileProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-all hover:scale-105 active:scale-95 overflow-hidden border-2 hover:border-[#C8102E] min-h-[160px] focus:outline-none focus-visible:ring-3 focus-visible:ring-[#C8102E] focus-visible:ring-offset-2"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`${name}, ${description}`}
    >
      <div className="h-46 relative overflow-hidden bg-white rounded">
        <ImageWithFallback
          src={image}
          alt={name}
          className="w-full h-full object-contain object-top"
        />
      </div>
      <div className="p-2 text-center -mt-1">
        <h3 className="mb-1 text-base font-medium" data-i18n>{name}</h3>
        <p className="text-muted-foreground text-sm" data-i18n>{description}</p>
      </div>
    </Card>
  );
}
