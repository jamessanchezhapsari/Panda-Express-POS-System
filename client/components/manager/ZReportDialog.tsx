/**
 * @fileoverview Z-Report dialog for end-of-day sales summary.
 * Archives daily orders and displays final revenue totals.
 * @module components/manager/ZReportDialog
 */

import { RefreshCw, Printer } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "../ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Separator } from "../ui/separator";
import { XReport } from "../../types";
import { formatHour, getTodayString } from "./utils";

/**
 * Props for the ZReportDialog component.
 * @interface ZReportDialogProps
 */
interface ZReportDialogProps {
  /** Whether to show the confirmation dialog. */
  showZConfirm: boolean;
  /** Handler to toggle confirmation dialog. */
  setShowZConfirm: (show: boolean) => void;
  /** Whether to show the report dialog. */
  showZReport: boolean;
  /** Handler to close the report. */
  handleZReportClose: () => void;
  /** Handler to confirm report generation. */
  handleZReportConfirm: () => void;
  /** Whether data is being loaded. */
  isLoading: boolean;
  /** Hourly sales data for the report. */
  zReportData: XReport[];
}

/**
 * Z-Report dialog for end-of-day sales summary.
 * Shows hourly breakdown and daily totals.
 * Archives orders when confirmed.
 *
 * @param {ZReportDialogProps} props - Component props.
 * @returns {JSX.Element} The Z-Report dialog.
 */
export function ZReportDialog({
  showZConfirm,
  setShowZConfirm,
  showZReport,
  handleZReportClose,
  handleZReportConfirm,
  isLoading,
  zReportData,
}: ZReportDialogProps) {
  return (
    <>
      {/* Z-Report Confirmation */}
      <AlertDialog open={showZConfirm} onOpenChange={setShowZConfirm}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Z-Report</AlertDialogTitle>
            <AlertDialogDescription>
              The Z-Report resets all daily totals to zero. Run only when closing for the day.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleZReportConfirm}>Run Z-Report</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Z-Report Dialog */}
      <Dialog open={showZReport} onOpenChange={handleZReportClose}>
        <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="px-6 pt-6 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl">Z-Report - End of Day ({getTodayString()})</DialogTitle>
              <DialogDescription className="text-base">Final daily sales report. Closing will reset totals.</DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto px-6 min-h-0">
            <div className="space-y-6 py-4">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <RefreshCw className="w-8 h-8 animate-spin" />
                </div>
              ) : zReportData.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">
                  No sales data for today
                </div>
              ) : (
                <>
                  {/* Summary row (hour === 999) */}
                  {(() => {
                    const summaryRow = zReportData.find(row => Number(row.hour) === 999);
                    const hourlyRows = zReportData.filter(row => Number(row.hour) !== 999);

                    return (
                      <>
                        {summaryRow && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="border rounded-lg p-4">
                              <p className="text-muted-foreground text-sm">Total Orders</p>
                              <p className="text-2xl">{summaryRow.orders}</p>
                            </div>
                            <div className="border rounded-lg p-4">
                              <p className="text-muted-foreground text-sm">Total Revenue</p>
                              <p className="text-2xl">${Number(summaryRow.revenue).toFixed(2)}</p>
                            </div>
                          </div>
                        )}

                        <Separator />

                        <div>
                          <h4 className="mb-3">Hourly Breakdown</h4>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Hour</TableHead>
                                <TableHead className="text-right">Orders</TableHead>
                                <TableHead className="text-right">Revenue</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {hourlyRows.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                                    No hourly data
                                  </TableCell>
                                </TableRow>
                              ) : (
                                hourlyRows.map((data) => (
                                  <TableRow key={data.hour}>
                                    <TableCell>{formatHour(Number(data.hour))}</TableCell>
                                    <TableCell className="text-right">{data.orders}</TableCell>
                                    <TableCell className="text-right">${Number(data.revenue).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          </div>

          <div className="px-6 pb-6 shrink-0 border-t">
            <div className="flex justify-between items-center pt-4">
              <p className="text-sm text-muted-foreground">
                Print this report for your records
              </p>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                disabled={isLoading || zReportData.length === 0}
              >
                <Printer className="w-4 h-4" />
                Print Z-Report
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
