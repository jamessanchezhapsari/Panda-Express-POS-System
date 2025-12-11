/**
 * @fileoverview Inventory management component with CRUD dialogs.
 * Provides inventory viewing, adding, editing, and deletion.
 * @module components/InventoryManagement
 */

import { useState, useImperativeHandle, forwardRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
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
import { Plus, Edit, Trash2, Eye } from "lucide-react";
import { InventoryItem } from "../types";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { SmallCheckbox } from "./SmallCheckbox";

/**
 * Props for the InventoryManagement component.
 * @interface InventoryManagementProps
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
  /** Opens the view dialog for a specific inventory item. */
  viewItem: (itemId: number) => void;
  /** Opens the edit dialog for a specific inventory item. */
  editItem: (item: InventoryItem) => void;
}

/**
 * Inventory management dialog with add, edit, view, and delete flows.
 * Exposes imperative methods via ref for parent control.
 *
 * @param {InventoryManagementProps} props - Component props.
 * @returns {JSX.Element} The inventory management UI.
 */
export const InventoryManagement = forwardRef<InventoryManagementHandle, InventoryManagementProps>(({
  inventory,
  onRefresh,
  onError,
  onSuccess,
}, ref) => {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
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
    viewItem: (itemId: number) => {
      handleView(itemId);
    },
    editItem: (item: InventoryItem) => {
      handleEdit(item);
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

  const handleView = async (itemId: number) => {
    try {
      const response = await authFetch(API_ENDPOINTS.INVENTORY.BY_ID(itemId), {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch inventory item");
      }
      const item = await response.json();
      setSelectedItem(item);
      setViewDialogOpen(true);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to fetch inventory item");
    }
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
      const response = await authFetch(API_ENDPOINTS.INVENTORY.CREATE, {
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
      // Full update using PUT endpoint
      const response = await authFetch(
        API_ENDPOINTS.INVENTORY.UPDATE(selectedItem.id),
        {
          method: "PUT",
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
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="protein">Protein</SelectItem>
                  <SelectItem value="vegetable">Vegetable</SelectItem>
                  <SelectItem value="starch">Starch</SelectItem>
                  <SelectItem value="sauce">Sauce</SelectItem>
                  <SelectItem value="garnish/nuts">Garnish/Nuts</SelectItem>
                  <SelectItem value="condiment">Condiment</SelectItem>
                  <SelectItem value="drink">Drink</SelectItem>
                  <SelectItem value="dessert">Dessert</SelectItem>
                  <SelectItem value="packaging">Packaging</SelectItem>
                </SelectContent>
              </Select>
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

      {/* Edit Dialog - Full Modification */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modify Inventory Item</DialogTitle>
            <DialogDescription>
              Update all details for {selectedItem?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="edit-quantity">Quantity</Label>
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
            <div>
              <Label htmlFor="edit-category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger id="edit-category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="protein">Protein</SelectItem>
                  <SelectItem value="vegetable">Vegetable</SelectItem>
                  <SelectItem value="starch">Starch</SelectItem>
                  <SelectItem value="sauce">Sauce</SelectItem>
                  <SelectItem value="garnish/nuts">Garnish/Nuts</SelectItem>
                  <SelectItem value="condiment">Condiment</SelectItem>
                  <SelectItem value="drink">Drink</SelectItem>
                  <SelectItem value="dessert">Dessert</SelectItem>
                  <SelectItem value="packaging">Packaging</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-unit">Unit</Label>
              <Input
                id="edit-unit"
                value={formData.unit}
                onChange={(e) =>
                  setFormData({ ...formData, unit: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="edit-reorder">Reorder Threshold</Label>
              <Input
                id="edit-reorder"
                type="number"
                value={formData.reorder_threshold}
                onChange={(e) =>
                  setFormData({ ...formData, reorder_threshold: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-2">
              <SmallCheckbox
                checked={formData.availability}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, availability: checked as boolean })
                }
              />
              <Label>Available</Label>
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

      {/* View Dialog - View Single Item */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Inventory Item Details</DialogTitle>
            <DialogDescription>
              Viewing details for item #{selectedItem?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">ID</Label>
                  <p className="font-medium">{selectedItem.id}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Name</Label>
                  <p className="font-medium">{selectedItem.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Category</Label>
                  <p className="font-medium">{selectedItem.category}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Quantity</Label>
                  <p className="font-medium">{selectedItem.quantity} {selectedItem.unit}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Unit</Label>
                  <p className="font-medium">{selectedItem.unit}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Reorder Threshold</Label>
                  <p className="font-medium">{selectedItem.reorder_threshold}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Availability</Label>
                  <p className="font-medium">{selectedItem.availability ? "Available" : "Unavailable"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Stock Status</Label>
                  <p className={`font-medium ${selectedItem.quantity <= selectedItem.reorder_threshold ? "text-orange-600" : "text-green-600"}`}>
                    {selectedItem.quantity <= selectedItem.reorder_threshold ? "Needs Restock" : "Adequate"}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (selectedItem) handleEdit(selectedItem);
                setViewDialogOpen(false);
              }}
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button onClick={() => setViewDialogOpen(false)}>
              Close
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
