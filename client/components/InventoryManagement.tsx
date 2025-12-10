import { useState, useImperativeHandle, forwardRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { Plus, Edit, Trash2 } from "lucide-react";
import { InventoryItem } from "../types";
import { API_ENDPOINTS } from "../config";

/**
 * Props for the inventory management dialog component.
 */
interface InventoryManagementProps {
  /** Current inventory items to display and manage. */
  inventory: InventoryItem[];
  /** Callback to refresh the inventory list after changes. */
  onRefresh: () => void;
  /** Handler for surfacing error messages to the parent component. */
  onError: (message: string) => void;
  /** Handler for surfacing success messages to the parent component. */
  onSuccess: (message: string) => void;
}

/**
 * Methods exposed to parent components to control the dialog.
 */
export interface InventoryManagementHandle {
  /** Opens the dialog to add a new inventory item. */
  openAddDialog: () => void;
}

export const InventoryManagement = forwardRef<InventoryManagementHandle, InventoryManagementProps>(({
  inventory,
  onRefresh,
  onError,
  onSuccess,
}, ref) => {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    quantity: "",
    category: "",
    unit: "",
    reorder_threshold: "",
    availability: true,
  });

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    openAddDialog: () => {
      resetForm();
      setAddDialogOpen(true);
    },
  }));

  const resetForm = () => {
    setFormData({
      name: "",
      quantity: "",
      category: "",
      unit: "",
      reorder_threshold: "",
      availability: true,
    });
  };

  const handleAdd = () => {
    resetForm();
    setAddDialogOpen(true);
  };

  const handleEdit = (item: InventoryItem) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      quantity: String(item.quantity),
      category: item.category,
      unit: item.unit,
      reorder_threshold: String(item.reorder_threshold),
      availability: item.availability,
    });
    setEditDialogOpen(true);
  };

  const handleDelete = (item: InventoryItem) => {
    setSelectedItem(item);
    setDeleteDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(API_ENDPOINTS.INVENTORY.CREATE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: formData.name,
          quantity: parseFloat(formData.quantity),
          category: formData.category,
          unit: formData.unit,
          reorder_threshold: parseFloat(formData.reorder_threshold),
          availability: formData.availability,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add inventory item");
      }

      onSuccess("Inventory item added successfully");
      setAddDialogOpen(false);
      resetForm();
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to add inventory item");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitEdit = async () => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    try {
      // Update quantity using the new endpoint
      const response = await fetch(
        API_ENDPOINTS.INVENTORY.UPDATE_QUANTITY(selectedItem.id),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            quantity: parseFloat(formData.quantity),
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update inventory item");
      }

      onSuccess("Inventory item updated successfully");
      setEditDialogOpen(false);
      setSelectedItem(null);
      resetForm();
      onRefresh();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to update inventory item"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(
        API_ENDPOINTS.INVENTORY.DELETE(selectedItem.id),
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete inventory item");
      }

      onSuccess("Inventory item deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedItem(null);
      onRefresh();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to delete inventory item"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="hidden">
        {/* Buttons are now rendered in ManagerDashboard */}
      </div>

      {/* Add Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Inventory Item</DialogTitle>
            <DialogDescription>
              Add a new item to the inventory system.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit</Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) =>
                  setFormData({ ...formData, unit: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="reorder_threshold">Reorder Threshold</Label>
              <Input
                id="reorder_threshold"
                type="number"
                value={formData.reorder_threshold}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    reorder_threshold: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitAdd} disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Inventory Quantity</DialogTitle>
            <DialogDescription>
              Update the quantity for {selectedItem?.name}. This will automatically
              track restock history if quantity increases.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-quantity">New Quantity</Label>
              <Input
                id="edit-quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: e.target.value })
                }
              />
              <p className="text-sm text-muted-foreground mt-1">
                Current: {selectedItem?.quantity} {selectedItem?.unit}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitEdit} disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Inventory Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedItem?.name}"? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
});

InventoryManagement.displayName = "InventoryManagement";
