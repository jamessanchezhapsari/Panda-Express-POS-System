import { RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { TopItems } from "../../types";

interface TopItemsDialogProps {
  isActive: boolean;
  topItemsData: TopItems[];
  dateFrom: string;
  dateTo: string;
  isLoading: boolean;
  onClose: () => void;
}

export function TopItemsDialog({
  isActive,
  topItemsData,
  dateFrom,
  dateTo,
  isLoading,
  onClose,
}: TopItemsDialogProps) {
  if (!isActive) return null;

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h3>Top Selling Items</h3>
        <Button variant="outline" size="sm" onClick={onClose}>
          Close Report
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Top 50 best-selling items from {dateFrom} to {dateTo}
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
                <TableHead>Rank</TableHead>
                <TableHead>Item Name</TableHead>
                <TableHead className="text-right">Quantity Sold</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topItemsData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No sales data for this period
                  </TableCell>
                </TableRow>
              ) : (
                topItemsData.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Badge variant={index < 3 ? 'default' : 'outline'}>
                        #{index + 1}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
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
