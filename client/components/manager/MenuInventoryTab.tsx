import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { SmallCheckbox } from "../SmallCheckbox";
import { Product } from "../ProductCard";
import { Edit } from "lucide-react";

interface MenuInventoryTabProps {
  products: Product[];
  menuAvailability: Record<string, boolean>;
  onAddItem: () => void;
  onUpdatePrice: () => void;
  onDeleteItem: () => void;
  onEditIngredients: () => void;
  onEditItem: (item: Product) => void;
  onToggleMenuAvailability: (id: string) => void;
}

export function MenuInventoryTab({
  products,
  menuAvailability,
  onAddItem,
  onUpdatePrice,
  onDeleteItem,
  onEditIngredients,
  onEditItem,
  onToggleMenuAvailability,
}: MenuInventoryTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onAddItem}>Add Item</Button>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onUpdatePrice}>Update Price</Button>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onDeleteItem}>Delete Item</Button>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={onEditIngredients}>Edit Ingredients</Button>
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
                  <TableCell>{item.name}</TableCell>
                  <TableCell className="capitalize">{item.category}</TableCell>
                  <TableCell>{Number(item.price).toFixed(2)}</TableCell>
                  <TableCell>
                    <SmallCheckbox
                      checked={menuAvailability[item.id]}
                      onCheckedChange={() => onToggleMenuAvailability(item.id)}
                    />
                  </TableCell>
                  <TableCell>{item.start_date ? new Date(item.start_date).toISOString().split('T')[0] : '-'}</TableCell>
                  <TableCell>{item.end_date ? new Date(item.end_date).toISOString().split('T')[0] : '-'}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditItem(item)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
