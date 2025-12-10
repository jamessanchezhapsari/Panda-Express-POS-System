/**
 * @fileoverview Menu items table tab for the manager dashboard.
 * Displays menu items with availability controls and edit actions.
 * @module components/manager/MenuInventoryTab
 */

import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { SmallCheckbox } from "../SmallCheckbox";
import { Product } from "../ProductCard";
import { Edit } from "lucide-react";
import { Switch } from "../ui/switch";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";

/**
 * Props for the MenuInventoryTab component.
 * @interface MenuInventoryTabProps
 */
interface MenuInventoryTabProps {
  /** List of menu products to display. */
  products: Product[];
  /** Map of product ID to availability status. */
  menuAvailability: Record<string, boolean>;
  /** Handler to open add item dialog. */
  onAddItem: () => void;
  /** Handler to open delete item dialog. */
  onDeleteItem: () => void;
  /** Handler to edit a menu item. */
  onEditItem: (item: Product) => void;
  /** Handler to edit item ingredients. */
  onEditIngredients: (itemId: string) => void;
  /** Handler to toggle item availability. */
  onToggleMenuAvailability: (id: string) => void;
}

/**
 * Menu items table tab for the manager dashboard.
 * Displays all menu items with:
 * - ID, name, category, and price
 * - Availability toggle
 * - Edit and ingredients buttons
 *
 * @param {MenuInventoryTabProps} props - Component props.
 * @returns {JSX.Element} The menu inventory tab.
 */
export function MenuInventoryTab({
  products,
  menuAvailability,
  onAddItem,
  onDeleteItem,
  onEditItem,
  onEditIngredients,
  onToggleMenuAvailability,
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
                    {item.is_seasonal && <Badge className="ml-2" variant="outline">Seasonal</Badge>}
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
