/**
 * @fileoverview Combo builder dialog component.
 * Allows users to customize combo meals by selecting sides and entrees.
 * @module components/ComboBuilder
 */

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Product } from "./ProductCard";
import { Check } from "lucide-react";
import { calculateComboPrice, isPremiumItem, formatPremiumCharge } from "@/utils/premiumCalculations";

/**
 * Props for the ComboBuilder dialog component.
 * @interface ComboBuilderProps
 */
interface ComboBuilderProps {
  /** Whether the dialog is currently visible. */
  open: boolean;
  /** Callback to close the dialog and reset selections. */
  onClose: () => void;
  /** Combo product being configured. */
  combo: Product;
  /** Available side options for the combo. */
  sides: Product[];
  /** Available entree options for the combo. */
  entrees: Product[];
  /** Handler invoked when a configured combo should be added to the cart. */
  onAddToCart: (combo: Product, selections: ComboSelection) => void;
  /** Indicates that selections should update an existing cart item. */
  editMode?: boolean;
  /** Pre-selected options when editing an existing combo. */
  initialSelections?: ComboSelection;
  /** Handler invoked when updating an existing combo in the cart. */
  onUpdateCart?: (selections: ComboSelection) => void;
}

/**
 * Selected options for a combo order.
 */
export interface ComboSelection {
  /** Legacy single-side selection retained for backwards compatibility. */
  side: Product | null;  // For backwards compatibility with single-side combos
  /** All side selections when multiple sides are supported. */
  sides: Product[];      // For multi-side combos
  /** List of chosen entrees. */
  entrees: Product[];
}

/**
 * Combo builder dialog component for customizing combo meals.
 * Allows selection of sides and entrees based on the combo type configuration.
 * Supports both creating new combos and editing existing ones.
 * Shows premium item indicators and calculates total price with premium charges.
 *
 * @param {ComboBuilderProps} props - Component props.
 * @returns {JSX.Element} The combo builder dialog.
 */
export function ComboBuilder({ open, onClose, combo, sides, entrees, onAddToCart, editMode = false, initialSelections, onUpdateCart }: ComboBuilderProps) {
  const [selectedSides, setSelectedSides] = useState<Product[]>([]);
  const [selectedEntrees, setSelectedEntrees] = useState<Product[]>([]);

  // Sync state with initialSelections when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedSides(initialSelections?.sides || (initialSelections?.side ? [initialSelections.side] : []));
      setSelectedEntrees(initialSelections?.entrees || []);
    }
  }, [open, initialSelections]);

  // Determine how many entrees and sides this combo needs from comboConfig
  const maxEntrees = combo.comboConfig?.num_entrees ||
    (combo.id === "combo1" ? 1 : combo.id === "combo2" ? 2 : 3);
  const maxSides = combo.comboConfig?.num_sides || 1;

  const handleClose = () => {
    setSelectedSides([]);
    setSelectedEntrees([]);
    onClose();
  };

  const handleAddToCart = () => {
    if (selectedSides.length !== maxSides || selectedEntrees.length !== maxEntrees) {
      return;
    }

    if (editMode && onUpdateCart) {
      onUpdateCart({
        side: selectedSides[0] || null,  // For backwards compatibility
        sides: selectedSides,
        entrees: selectedEntrees
      });
    } else {
      onAddToCart(combo, {
        side: selectedSides[0] || null,  // For backwards compatibility
        sides: selectedSides,
        entrees: selectedEntrees
      });
    }

    setSelectedSides([]);
    setSelectedEntrees([]);
    onClose();
  };

  const addEntree = (entree: Product) => {
    if (selectedEntrees.length < maxEntrees) {
      setSelectedEntrees([...selectedEntrees, entree]);
    } else {
      // If at max capacity, replace the last selected entree
      const newEntrees = [...selectedEntrees];
      newEntrees[newEntrees.length - 1] = entree;
      setSelectedEntrees(newEntrees);
    }
  };

  const removeEntree = (entree: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const indexToRemove = selectedEntrees.findIndex(e => e.id === entree.id);
    if (indexToRemove !== -1) {
      const newEntrees = [...selectedEntrees];
      newEntrees.splice(indexToRemove, 1);
      setSelectedEntrees(newEntrees);
    }
  };

  const addSide = (side: Product) => {
    if (selectedSides.length < maxSides) {
      setSelectedSides([...selectedSides, side]);
    } else {
      // If at max capacity, replace the last selected side
      const newSides = [...selectedSides];
      newSides[newSides.length - 1] = side;
      setSelectedSides(newSides);
    }
  };

  const removeSide = (side: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const indexToRemove = selectedSides.findIndex(s => s.id === side.id);
    if (indexToRemove !== -1) {
      const newSides = [...selectedSides];
      newSides.splice(indexToRemove, 1);
      setSelectedSides(newSides);
    }
  };

  const getSideCount = (side: Product) => {
    return selectedSides.filter(s => s.id === side.id).length;
  };

  const getEntreeCount = (entree: Product) => {
    return selectedEntrees.filter(e => e.id === entree.id).length;
  };

  const calculateTotalPrice = () => {
    return calculateComboPrice(combo.price, selectedEntrees);
  };

  const canAddToCart = selectedSides.length === maxSides && selectedEntrees.length === maxEntrees;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-[95vw] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <div className="px-6 pt-6 shrink-0">
          <DialogHeader>
            <DialogTitle className="text-2xl">{combo.name}</DialogTitle>
            <DialogDescription className="text-base">
              {combo.description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-6 min-h-0">
          <div className="space-y-8 py-4">
            {/* Side Selection */}
            <div>
              <h3 className="mb-4 text-lg">
                Choose Your Side{maxSides > 1 ? 's' : ''} ({selectedSides.length}/{maxSides})
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                Click a side to add it. Click the number badge to remove.
              </p>
              <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {sides.map((side) => {
                  const count = getSideCount(side);

                  return (
                    <button
                      key={side.id}
                      onClick={() => addSide(side)}
                      className={`relative border-2 rounded-lg p-4 active:scale-95 transition-all min-h-[140px] ${
                        count > 0 ? 'border-primary bg-primary/10' : 'border-border'
                      }`}
                    >
                      {count > 0 && (
                        <button
                          onClick={(e) => removeSide(side, e)}
                          className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center hover:bg-primary/90 active:scale-90 transition-all z-10"
                        >
                          <span className="text-sm">{count}</span>
                        </button>
                      )}
                      <img
                        src={side.image}
                        alt={side.name}
                        className="w-full h-20 object-contain mb-3"
                      />
                      <p className="text-center leading-tight">{side.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <Separator />

            {/* Entree Selection */}
            <div>
              <h3 className="mb-4 text-lg">
                Choose Your Entrees ({selectedEntrees.length}/{maxEntrees})
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                Click an entree to add it. Click the number badge to remove.
              </p>
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {entrees.map((entree) => {
                  const isPremium = isPremiumItem(entree);
                  const count = getEntreeCount(entree);

                  return (
                    <button
                      key={entree.id}
                      onClick={() => addEntree(entree)}
                      className={`relative border-2 rounded-lg p-4 active:scale-95 transition-all min-h-[180px] ${
                        count > 0 ? 'border-primary bg-primary/10' : 'border-border'
                      }`}
                    >
                      {count > 0 && (
                        <button
                          onClick={(e) => removeEntree(entree, e)}
                          className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center hover:bg-primary/90 active:scale-90 transition-all z-10"
                        >
                          <span className="text-sm">{count}</span>
                        </button>
                      )}
                      <img
                        src={entree.image}
                        alt={entree.name}
                        className="w-full h-24 object-contain mb-3"
                      />
                      <p className="text-center mb-2 leading-tight">{entree.name}</p>
                      {isPremium && (
                        <div className="flex justify-center">
                          <Badge variant="default" className="text-xs">Premium {formatPremiumCharge(entree.premium_charge || 1.50)}</Badge>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t bg-background px-4 py-2 -mb-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col justify-center">
              <p className="text-muted-foreground text-xs leading-tight">Total Price</p>
              <p className="text-xl font-semibold leading-tight">${calculateTotalPrice().toFixed(2)}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={handleClose} className="h-10 px-6 text-sm">
                Cancel
              </Button>
              <Button onClick={handleAddToCart} disabled={!canAddToCart} className="h-10 px-8 text-sm">
                {editMode ? "Update" : "Add to Cart"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
