/**
 * @fileoverview Item card component for displaying menu items.
 * Used in combo builders and quick add sheets.
 * @module components/kiosk/ItemCard
 */

import { Card } from "../ui/card";
import { ImageWithFallback } from "../ui/image-with-fallback";

/**
 * Props for the ItemCard component.
 * @interface ItemCardProps
 */
interface ItemCardProps {
  /** Internal item name. */
  name: string;
  /** Translated display name. */
  displayName?: string;
  /** Image URL for the item. */
  image: string;
  /** Calorie count if available. */
  calories?: number;
  /** Whether this is a premium item. */
  premium?: boolean;
  /** Premium charge amount. */
  premium_charge?: number;
  /** Whether this item is selected. */
  selected?: boolean;
  /** Item price if shown. */
  price?: number;
  is_seasonal?: boolean;
  onClick: () => void;
}

export function ItemCard({ name, displayName, image, calories, premium, premium_charge, selected, price, is_seasonal, onClick }: ItemCardProps) {
  /** Click handler. */
  onClick: () => void;
}

/**
 * Item card for displaying a selectable menu item.
 * Shows image, name, price, and premium indicator.
 *
 * @param {ItemCardProps} props - Component props.
 * @returns {JSX.Element} The item card.
 */
export function ItemCard({ name, displayName, image, calories, premium, premium_charge, selected, price, onClick }: ItemCardProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const premiumLabel = premium ? `+$${(premium_charge || 1.3).toFixed(2)}` : '';

  return (
    <Card
      className={`cursor-pointer transition-all active:scale-95 overflow-visible min-h-[160px] p-4 rounded-lg relative flex flex-col gap-2 focus:outline-none focus-visible:ring-3 focus-visible:ring-[#C8102E] focus-visible:ring-offset-2 ${
        selected
          ? 'border-2 border-primary bg-primary/10 shadow-sm'
          : 'border-2 border-border hover:border-muted hover:shadow-lg'
      }`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-pressed={selected}
      aria-label={`${displayName || name}${is_seasonal ? ', seasonal item' : ''}${premium ? `, premium item, ${premiumLabel}` : ''}${price ? `, $${price.toFixed(2)}` : ''}${calories ? `, ${calories} calories` : ''}${selected ? ', selected' : ''}`}
    >
      {/* small top-right selected indicator like cashier layout */}
      {selected && (
        <div className="absolute -top-3 -right-3 bg-primary text-primary-foreground rounded-full w-9 h-9 flex items-center justify-center z-10 shadow-lg ring-2 ring-white">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      {is_seasonal && (
        <div className="absolute left-1/2 -top-2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="px-2 py-0.5 text-xs font-semibold text-white bg-[#C8102E] rounded-full shadow" data-i18n>
            Seasonal
          </div>
        </div>
      )}

      {premium && !is_seasonal && (
        <div className="absolute left-1/2 -top-2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="px-3 py-0.5 text-xs font-semibold text-white bg-gray-900 rounded-full shadow">
            {premiumLabel}
          </div>
        </div>
      )}

      {premium && is_seasonal && (
        <div className="absolute right-1 -top-2 z-20 pointer-events-none">
          <div className="px-2 py-0.5 text-xs font-semibold text-white bg-gray-900 rounded-full shadow">
            {premiumLabel}
          </div>
        </div>
      )}

      <div className="min-h-[36px] flex items-center justify-center text-center">
        <h4 data-i18n className="text-sm font-medium leading-tight line-clamp-2">
          {displayName || name}
        </h4>
      </div>

      <div className="w-full h-28 flex items-center justify-center overflow-hidden bg-white rounded">
        <ImageWithFallback
          src={image}
          alt={name}
          className="max-h-full max-w-full object-contain"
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
