/**
 * @fileoverview Kitchen display page component.
 * Provides real-time order queue display for kitchen staff.
 * @module pages/KitchenPage
 */

import KitchenDisplay from "../components/kitchen/OrderQueue";
import { KitchenStatusProvider } from "../contexts/KitchenStatusContext";

/**
 * Kitchen page component wrapping the order queue display.
 * Provides real-time order queue for kitchen staff with:
 * - Pending orders sorted by timestamp
 * - Order completion functionality
 * - WebSocket-based live updates
 * - Kitchen status monitoring (locked/maintenance)
 *
 * @returns {JSX.Element} The kitchen display page wrapped with status provider.
 */
export function KitchenPage(): JSX.Element {
  return (
    <KitchenStatusProvider>
      <KitchenDisplay />
    </KitchenStatusProvider>
  );
}

export default KitchenPage;
