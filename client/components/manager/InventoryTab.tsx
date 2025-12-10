/**
 * @fileoverview Inventory tab wrapper for the manager dashboard.
 * Provides inventory management functionality.
 * @module components/manager/InventoryTab
 */

import { RefObject } from "react";
import { InventoryManagement, InventoryManagementHandle } from "../InventoryManagement";
import { InventoryItem } from "../../types";

/**
 * Props for the InventoryTab component.
 * @interface InventoryTabProps
 */
interface InventoryTabProps {
  /** Ref to access inventory management methods. */
  inventoryManagementRef: RefObject<InventoryManagementHandle>;
  /** Current inventory items. */
  inventory: InventoryItem[];
  /** Handler to refresh inventory data. */
  onRefresh: () => void;
  /** Handler for error notifications. */
  onError: (message: string) => void;
  /** Handler for success notifications. */
  onSuccess: (message: string) => void;
}

/**
 * Inventory tab component wrapping the InventoryManagement component.
 * Provides inventory viewing and management within the manager dashboard.
 *
 * @param {InventoryTabProps} props - Component props.
 * @returns {JSX.Element} The inventory management tab.
 */
export function InventoryTab({
  inventoryManagementRef,
  inventory,
  onRefresh,
  onError,
  onSuccess,
}: InventoryTabProps) {
  return (
    <InventoryManagement
      ref={inventoryManagementRef}
      inventory={inventory}
      onRefresh={onRefresh}
      onError={onError}
      onSuccess={onSuccess}
    />
  );
}
