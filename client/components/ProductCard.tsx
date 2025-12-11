import { Button } from "./ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Plus, Minus } from "lucide-react";

/**
 * Menu product displayed for purchase.
 */
export interface Product {
  /** Unique identifier used to track the item. */
  id: string;
  /** Public-facing name of the product. */
  name: string;
  /** Short description shown beneath the title. */
  description: string;
  /** Base price before any modifiers. */
  price: number;
  /** Category grouping such as entree, side, or combo. */
  category: string;
  /** URL for the product image. */
  image: string;
  /** Indicates if the product should be highlighted as popular. */
  popular?: boolean;
  /** Whether the product can currently be ordered. */
  availability?: boolean;
  /** Whether this is a limited-time seasonal item. */
  is_seasonal?: boolean;
  /** Whether this item incurs a premium charge. */
  is_premium?: boolean;
  /** Extra charge amount for premium items. */
  premium_charge?: number;
  /** Optional configuration defining how many entrees and sides a combo supports. */
  comboConfig?: {
    /** Number of entrees allowed in the combo. */
    num_entrees: number;
    /** Number of sides allowed in the combo. */
    num_sides: number;
  };
}

/**
 * Props accepted by the ProductCard UI component.
 */
interface ProductCardProps {
  /** Product to render. */
  product: Product;
  /** Current quantity of this product in the cart. */
  quantity: number;
  /** Handler invoked when the user adds a product. */
  onAdd: () => void;
  /** Handler invoked when the user removes a product. */
  onRemove: () => void;
}

export function ProductCard({ product, quantity, onAdd, onRemove }: ProductCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-video relative overflow-hidden bg-gray-100">
        <img
          src={product.image}
          alt={product.name}
          className="object-cover w-full h-full"
        />
        {product.popular && (
          <Badge className="absolute top-2 right-2">Popular</Badge>
        )}
      </div>
      <CardHeader>
        <CardTitle>{product.name}</CardTitle>
        <p className="text-muted-foreground">{product.description}</p>
      </CardHeader>
      <CardContent>
        <p className="text-primary">
          ${product.price.toFixed(2)}{product.category === "combos" && "+"}
        </p>
      </CardContent>
      <CardFooter className="flex gap-2">
        {quantity === 0 ? (
          <Button onClick={onAdd} className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Add to Cart
          </Button>
        ) : (
          <div className="flex items-center gap-2 w-full">
            <Button onClick={onRemove} variant="outline" size="icon">
              <Minus className="w-4 h-4" />
            </Button>
            <span className="flex-1 text-center">{quantity}</span>
            <Button onClick={onAdd} size="icon">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
