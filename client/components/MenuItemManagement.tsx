/**
 * @fileoverview Menu item management component with CRUD dialogs.
 * Provides add, edit, and delete functionality for menu items.
 * @module components/MenuItemManagement
 */

import { useState } from "react";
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
import { Plus, Edit, Trash2, DollarSign } from "lucide-react";
import { API_ENDPOINTS } from "../config";
import { authFetch } from "../utils/authFetch";
import { Product } from "./ProductCard";

/**
 * Props for the MenuItemManagement component.
 * @interface MenuItemManagementProps
 */
interface MenuItemManagementProps {
  /** Current menu items. */
  menuItems: Product[];
  /** Handler to refresh menu items. */
  onRefresh: () => void;
  /** Handler for error notifications. */
  onError: (message: string) => void;
  /** Handler for success notifications. */
  onSuccess: (message: string) => void;
}

/**
 * Menu item management with add, edit, and delete dialogs.
 *
 * @param {MenuItemManagementProps} props - Component props.
 * @returns {JSX.Element} The menu management UI.
 */
export function MenuItemManagement({
  menuItems,
  onRefresh,
  onError,
  onSuccess,
}: MenuItemManagementProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editPriceDialogOpen, setEditPriceDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    category: "entrees",
    price: "",
    availability: true,
    imageUrl: "",
  });

  const [newPrice, setNewPrice] = useState("");

  const resetForm = () => {
    setFormData({
      name: "",
      category: "entrees",
      price: "",
      availability: true,
      imageUrl: "",
    });
  };

  const handleAdd = () => {
    resetForm();
    setAddDialogOpen(true);
  };

  const handleEditPrice = (item: Product) => {
    setSelectedItem(item);
    setNewPrice(String(item.price));
    setEditPriceDialogOpen(true);
  };

  const handleDelete = (item: Product) => {
    setSelectedItem(item);
    setDeleteDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    setIsSubmitting(true);
    try {
      const response = await authFetch(API_ENDPOINTS.MENU_ITEMS.CREATE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: formData.name,
          category: formData.category,
          price: parseFloat(formData.price),
          availability: formData.availability,
          image_url: formData.imageUrl || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add menu item");
      }

      onSuccess("Menu item added successfully");
      setAddDialogOpen(false);
      resetForm();
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to add menu item");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitUpdatePrice = async () => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    try {
      const itemId = parseInt(selectedItem.id.replace(/[^0-9]/g, ""));
      const response = await fetch(
        API_ENDPOINTS.MENU_ITEMS.UPDATE_PRICE(itemId),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            price: parseFloat(newPrice),
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update price");
      }

      onSuccess("Menu item price updated successfully");
      setEditPriceDialogOpen(false);
      setSelectedItem(null);
      setNewPrice("");
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update price");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedItem) return;
    setIsSubmitting(true);
    try {
      const itemId = parseInt(selectedItem.id.replace(/[^0-9]/g, ""));
      const response = await authFetch(API_ENDPOINTS.MENU_ITEMS.DELETE(itemId), {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete menu item");
      }

      onSuccess("Menu item deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedItem(null);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to delete menu item");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <Button onClick={handleAdd} size="sm">
          <Plus className="w-4 h-4 mr-2" />
          Add Item
        </Button>
      </div>

      {/* Add Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Menu Item</DialogTitle>
            <DialogDescription>
              Add a new item to the menu.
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
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="entrees">Entrees</option>
                <option value="sides">Sides</option>
                <option value="appetizers">Appetizers</option>
                <option value="drinks">Drinks</option>
              </select>
            </div>
            <div>
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="imageUrl">Image URL (optional)</Label>
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={formData.imageUrl}
                onChange={(e) =>
                  setFormData({ ...formData, imageUrl: e.target.value })
                }
              />
              {formData.imageUrl && (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground mb-1">Preview:</p>
                  <img
                    src={formData.imageUrl}
                    alt="Preview"
                    className="w-32 h-32 object-cover rounded border"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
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

      {/* Edit Price Dialog */}
      <Dialog open={editPriceDialogOpen} onOpenChange={setEditPriceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Menu Item Price</DialogTitle>
            <DialogDescription>
              Update the price for {selectedItem?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-price">New Price</Label>
              <Input
                id="edit-price"
                type="number"
                step="0.01"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
              <p className="text-sm text-muted-foreground mt-1">
                Current: ${selectedItem?.price.toFixed(2)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditPriceDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitUpdatePrice} disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Price"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Menu Item</AlertDialogTitle>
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
}
