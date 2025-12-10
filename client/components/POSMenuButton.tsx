import { Button } from "./ui/button";
import { Product } from "./ProductCard";

/**
 * Props for a menu button in the POS interface.
 */
interface POSMenuButtonProps {
  /** Product the button represents. */
  product: Product;
  /** Handler called when the product is added to the cart. */
  onAdd: () => void;
}

export function POSMenuButton({ product, onAdd }: POSMenuButtonProps) {
  return (
    <Button
      onClick={onAdd}
      variant="outline"
      className="h-auto min-h-[160px] flex-col items-start p-4 hover:bg-primary/10 active:bg-primary/20 justify-between touch-none select-none w-full"
    >
      <div className="w-full flex items-start gap-4 mb-3">
        <img
          src={product.image}
          alt={product.name}
          className="w-24 h-24 object-contain flex-shrink-0"
        />
        <div className="flex-1 text-left min-w-0">
          <p className="leading-tight break-words whitespace-normal overflow-wrap-anywhere">{product.name}</p>
        </div>
      </div>
      <p className="text-primary w-full text-left text-lg">
        ${product.price.toFixed(2)}{product.category === "combos" && "+"}
      </p>
    </Button>
  );
}
