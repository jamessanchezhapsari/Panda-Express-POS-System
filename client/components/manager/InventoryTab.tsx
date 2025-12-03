import { RefObject } from "react";
import { InventoryManagement, InventoryManagementHandle } from "../InventoryManagement";
import { InventoryItem } from "../../types";

interface InventoryTabProps {
  inventoryManagementRef: RefObject<InventoryManagementHandle>;
  inventory: InventoryItem[];
  onRefresh: () => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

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
