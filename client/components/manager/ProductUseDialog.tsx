import { RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { ProductUse } from "../../types";

interface ProductUseDialogProps {
  isActive: boolean;
  productUseData: ProductUse[];
  dateFrom: string;
  dateTo: string;
  isLoading: boolean;
  onClose: () => void;
}

export function ProductUseDialog({
  isActive,
  productUseData,
  dateFrom,
  dateTo,
  isLoading,
  onClose,
}: ProductUseDialogProps) {
  if (!isActive) return null;

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h3>Product Usage Report</h3>
        <Button variant="outline" size="sm" onClick={onClose}>
          Close Report
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Ingredient usage breakdown from {dateFrom} to {dateTo}
      </p>
      <ScrollArea className="h-[calc(100vh-320px)]">
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Ingredient Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead className="text-right">Qty Used</TableHead>
                <TableHead className="text-right">Qty Left</TableHead>
                <TableHead>Needs Restock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productUseData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No product usage data for this period
                  </TableCell>
                </TableRow>
              ) : (
                productUseData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.id}</TableCell>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="capitalize">{item.category}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell className="text-right">{item.quantity_used}</TableCell>
                    <TableCell className="text-right">{item.quantity_left}</TableCell>
                    <TableCell>
                      <Badge variant={item.needs_restock === 'YES' ? 'destructive' : 'secondary'}>
                        {item.needs_restock}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </ScrollArea>
    </>
  );
}
