/**
 * @fileoverview Top selling items report dialog component.
 * Displays best-selling menu items for a date range.
 * @module components/manager/TopItemsDialog
 */

import { RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { TopItems } from "../../types";

/**
 * Props for the TopItemsDialog component.
 * @interface TopItemsDialogProps
 */
interface TopItemsDialogProps {
  /** Whether the report is currently displayed. */
  isActive: boolean;
  /** Top selling items data. */
  topItemsData: TopItems[];
  /** Start date of the report period. */
  dateFrom: string;
  /** End date of the report period. */
  dateTo: string;
  /** Whether data is being loaded. */
  isLoading: boolean;
  /** Handler to close the report. */
  onClose: () => void;
}

/**
 * Top selling items report showing best performers.
 * Displays item names and quantities sold with ranking.
 *
 * @param {TopItemsDialogProps} props - Component props.
 * @returns {JSX.Element|null} The top items report or null if inactive.
 */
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
