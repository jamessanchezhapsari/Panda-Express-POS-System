import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { ItemCard } from "./ItemCard";
import { Product } from "@/components/ProductCard";
import { useLanguage } from "@/contexts/LanguageContext";

const textMap: Record<string, Record<string, string>> = {
  "Tap an item to add it to your cart": {
    es: "Toca un artículo para agregarlo a tu carrito",
    fr: "Touchez un article pour l'ajouter à votre panier",
    zh: "点击商品加入购物车",
  },
  Close: { es: "Cerrar", fr: "Fermer", zh: "关闭" },
};

function translate(text: string, lang: string) {
  if (lang === "en") return text;
  return textMap[text]?.[lang] || text;
}

interface QuickAddSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function QuickAddSheet({
  open,
  title,
  subtitle,
  products,
  onClose,
  onSelectProduct,
}: QuickAddSheetProps) {
  const { currentLang } = useLanguage();

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-5xl w-full max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold" data-i18n>
            {title}
          </DialogTitle>
          {subtitle && (
            <DialogDescription className="text-lg text-muted-foreground" data-i18n>
              {subtitle}
            </DialogDescription>
          )}
          <p className="text-sm text-muted-foreground mt-2">
            {translate("Tap an item to add it to your cart", currentLang)}
          </p>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="text-left"
            >
              <ItemCard
                name={product.name}
                image={product.image}
                displayName={product.name}
                onClick={() => onSelectProduct(product)}
              />
              <div className="mt-2 text-center">
                <p className="text-lg font-semibold">${product.price.toFixed(2)}</p>
                <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-6">
          <Button variant="outline" size="lg" onClick={onClose}>
            {translate("Close", currentLang)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
