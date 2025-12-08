import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { SmallCheckbox } from "../SmallCheckbox";
import { Product } from "../ProductCard";
import { Edit } from "lucide-react";
import { Switch } from "../ui/switch";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";

interface MenuInventoryTabProps {
  products: Product[];
  menuAvailability: Record<string, boolean>;
  onAddItem: () => void;
  onDeleteItem: () => void;
  onEditItem: (item: Product) => void;
  onEditIngredients: (itemId: string) => void;
  onToggleMenuAvailability: (id: string) => void;
  onTogglePremium: (id: string, isPremium: boolean) => void;
  onUpdatePremiumCharge: (id: string, charge: number) => void;
}

export function MenuInventoryTab({
  products,
  menuAvailability,
  onAddItem,
  onDeleteItem,
  onEditItem,
  onEditIngredients,
  onToggleMenuAvailability,
  onTogglePremium,
  onUpdatePremiumCharge,
}: MenuInventoryTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onAddItem}>Add Item</Button>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onDeleteItem}>Delete Item</Button>
      </div>

      <ScrollArea className="h-[calc(100vh-280px)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>id</TableHead>
              <TableHead>name</TableHead>
              <TableHead>category</TableHead>
              <TableHead>price</TableHead>
              <TableHead>availability</TableHead>
              <TableHead>Premium</TableHead>
              <TableHead>Premium Charge</TableHead>
              <TableHead>start_date</TableHead>
              <TableHead>end_date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products
              .slice()
              .sort((a, b) => Number(a.id) - Number(b.id))
              .map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.id}</TableCell>
                  <TableCell>
                    {item.name}
                    {item.is_premium && <Badge className="ml-2" variant="secondary">Premium</Badge>}
                  </TableCell>
                  <TableCell className="capitalize">{item.category}</TableCell>
                  <TableCell>{Number(item.price).toFixed(2)}</TableCell>
                  <TableCell>
                    <SmallCheckbox
                      checked={menuAvailability[item.id]}
                      onCheckedChange={() => onToggleMenuAvailability(item.id)}
                    />
                  </TableCell>
                  <TableCell>
                    {item.category === 'entree' ? (
                      <Switch
                        checked={item.is_premium || false}
                        onCheckedChange={(checked) => onTogglePremium(item.id, checked)}
                      />
                    ) : (
                      <span className="text-muted-foreground text-xs">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {item.category === 'entree' && item.is_premium ? (
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.01"
                        value={item.premium_charge || 1.30}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val) && val >= 0 && val <= 10) {
                            onUpdatePremiumCharge(item.id, val);
                          }
                        }}
                        className="w-20 h-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                    ) : (
                      <span className="text-muted-foreground text-xs">-</span>
                    )}
                  </TableCell>
                  <TableCell>{item.start_date ? new Date(item.start_date).toISOString().split('T')[0] : '-'}</TableCell>
                  <TableCell>{item.end_date ? new Date(item.end_date).toISOString().split('T')[0] : '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditItem(item)}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditIngredients(item.id)}
                        title="Edit Ingredients"
                      >
                        <Edit className="w-4 h-4" />
                        Ingredients
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
