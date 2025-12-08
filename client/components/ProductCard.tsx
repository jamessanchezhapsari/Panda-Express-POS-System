import { Button } from "./ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Plus, Minus } from "lucide-react";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  popular?: boolean;
  availability?: boolean;
  start_date?: string;
  end_date?: string;
  is_premium?: boolean;
  premium_charge?: number;
  comboConfig?: {
    num_entrees: number;
    num_sides: number;
  };
}

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: () => void;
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
