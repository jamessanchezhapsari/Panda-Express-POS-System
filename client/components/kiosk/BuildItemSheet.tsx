import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { ItemCard } from "./ItemCard";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { Card } from "../ui/card";
import { QuantityStepper } from "./QuantityStepper";
import { Badge } from "../ui/badge";
import { X, Check } from "lucide-react";
import { Product } from "../../types";

interface BuildItemSheetProps {
  open: boolean;
  onClose: () => void;
  comboType: "bowl" | "plate" | "bigger-plate";
  onAddToCart: (selections: ComboSelection) => void;
}

export interface ComboSelection {
  side?: Product;
  entrees: Product[];
  quantity: number;
}


const sides: Product[] = [
  {
    id: "8",
    name: "Fried Rice",
    description: "Prepared steamed white rice with soy sauce, eggs, peas, carrots and green onions",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png"
  },
  {
    id: "9",
    name: "Chow Mein",
    description: "Stir-fried wheat noodles with onions, celery and cabbage",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_ChowMein.png"
  },
  {
    id: "11",
    name: "White Rice",
    description: "Healthy and delicious white rice from the stovetop",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_WhiteRice.png"
  },
  {
    id: "10",
    name: "Super Greens",
    description: "A healthier side of hand-cut super greens (broccoli, kale, cabbage)",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Vegetables_SuperGreens.png"
  }
];

const entrees: Product[] = [
  {
    id: "1",
    name: "Orange Chicken",
    description: "Our signature sweet and spicy chicken",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png"
  },
  {
    id: "2",
    name: "Beijing Beef",
    description: "Crispy beef, bell peppers and onions in a sweet-tangy sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BeijingBeef.png"
  },
  {
    id: "4",
    name: "Broccoli Beef",
    description: "Tender beef and fresh broccoli in a ginger soy sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BroccoliBeef.png"
  },
  {
    id: "3",
    name: "Kung Pao Chicken",
    description: "Spicy chicken with peanuts and vegetables",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_KungPaoChicken.png"
  },
  {
    id: "5",
    name: "Honey Walnut Shrimp",
    description: "Large tempura-battered shrimp, honey sauce and candied walnuts",
    price: 11.00,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Seafood_HoneyWalnutShrimp.png"
  },
  {
    id: "6",
    name: "Grilled Teriyaki Chicken",
    description: "Grilled chicken thigh hand-sliced to order and served with teriyaki sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_GrilledTeriyakiChicken.png"
  }
];

const comboConfig = {
  bowl: { name: "Bowl", basePrice: 8.30, entreeCount: 1 },
  plate: { name: "Plate", basePrice: 11.00, entreeCount: 2 },
  "bigger-plate": { name: "Bigger Plate", basePrice: 13.40, entreeCount: 3 }
};

export function BuildItemSheet({ open, onClose, comboType, onAddToCart }: BuildItemSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSide, setSelectedSide] = useState<Product | undefined>();
  const [selectedEntrees, setSelectedEntrees] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);

  const config = comboConfig[comboType];
  const maxEntrees = config.entreeCount;
  const currentProgress = (step / 3) * 100;

  const handleSelectSide = (side: Product) => {
    setSelectedSide(side);
  };

  const handleSelectEntree = (entree: Product) => {
    if (selectedEntrees.find(e => e.id === entree.id && selectedEntrees.filter(e2 => e2.id === entree.id).length > 0)) {
      if (selectedEntrees.length < maxEntrees) {
        setSelectedEntrees([...selectedEntrees, entree]);
      }
    } else if (selectedEntrees.length < maxEntrees) {
      setSelectedEntrees([...selectedEntrees, entree]);
    }
  };

  const handleRemoveEntree = (index: number) => {
    setSelectedEntrees(selectedEntrees.filter((_, i) => i !== index));
  };

  const canProceedStep1 = selectedSide !== undefined;
  const canProceedStep2 = selectedEntrees.length === maxEntrees;

  const handleNext = () => {
    if (step === 1 && canProceedStep1) {
      setStep(2);
    } else if (step === 2 && canProceedStep2) {
      setStep(3);
    }
  };

  const handleAddToCartClick = () => {
    if (selectedSide && selectedEntrees.length === maxEntrees) {
      onAddToCart({
        side: selectedSide,
        entrees: selectedEntrees,
        quantity
      });
      // Reset state
      setStep(1);
      setSelectedSide(undefined);
      setSelectedEntrees([]);
      setQuantity(1);
    }
  };

  const calculateTotal = () => {
    const premiumCount = selectedEntrees.filter(e => e.id === "5").length;
    return (config.basePrice + premiumCount * 1.30) * quantity;
  };

  const handleCloseSheet = () => {
    // Reset state when closing
    setStep(1);
    setSelectedSide(undefined);
    setSelectedEntrees([]);
    setQuantity(1);
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && handleCloseSheet()}>
      <SheetContent side="right" className="w-full sm:max-w-4xl p-0 flex flex-col gap-0 h-full max-h-screen bg-white">
        <SheetHeader className="border-b p-6 shrink-0 bg-gradient-to-r from-[#C8102E]/5 to-[#A00E25]/5">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-3xl font-bold text-gray-900">Build Your {config.name}</SheetTitle>
            <button 
              onClick={handleCloseSheet} 
              className="px-6 py-2 rounded-xl bg-white hover:bg-gray-100 border-2 border-gray-200 font-medium text-base transition-all duration-300 hover:scale-105"
            >
              Cancel
            </button>
          </div>
          <SheetDescription className="sr-only">
            Customize your {config.name} by selecting a side and {config.entreeCount} entree{config.entreeCount > 1 ? "s" : ""}
          </SheetDescription>
          <Progress value={currentProgress} className="h-3 mt-6" />
          <div className="flex items-center justify-between mt-4 gap-2">
            <div className={`flex items-center gap-2 text-base ${step >= 1 ? "text-[#C8102E]" : "text-gray-400"}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-base font-bold ${
                step > 1 ? "bg-[#C8102E] text-white" : step === 1 ? "bg-[#C8102E]/20 text-[#C8102E] border-2 border-[#C8102E]" : "bg-gray-200 text-gray-500"
              }`}>
                {step > 1 ? <Check className="w-5 h-5" /> : "1"}
              </div>
              <span className="hidden sm:inline font-medium">Side</span>
            </div>
            <div className={`flex items-center gap-2 text-base ${step >= 2 ? "text-[#C8102E]" : "text-gray-400"}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-base font-bold ${
                step > 2 ? "bg-[#C8102E] text-white" : step === 2 ? "bg-[#C8102E]/20 text-[#C8102E] border-2 border-[#C8102E]" : "bg-gray-200 text-gray-500"
              }`}>
                {step > 2 ? <Check className="w-5 h-5" /> : "2"}
              </div>
              <span className="hidden sm:inline font-medium">Entrees</span>
            </div>
            <div className={`flex items-center gap-2 text-base ${step >= 3 ? "text-[#C8102E]" : "text-gray-400"}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-base font-bold ${
                step === 3 ? "bg-[#C8102E]/20 text-[#C8102E] border-2 border-[#C8102E]" : "bg-gray-200 text-gray-500"
              }`}>
                3
              </div>
              <span className="hidden sm:inline">Review</span>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {/* Step 1: Choose Side */}
            {step === 1 && (
              <>
                <div className="mb-6">
                  <h3 className="mb-2">Choose Your Side</h3>
                  <p className="text-muted-foreground">Select one option to continue</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {sides.map((side) => (
                    <ItemCard
                      key={side.id}
                      name={side.name}
                      image={side.image}
                      selected={selectedSide?.id === side.id}
                      onClick={() => handleSelectSide(side)}
                    />
                  ))}
                </div>
                {selectedSide && (
                  <Card className="mt-6 p-4 bg-primary/5 border-primary/20">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0">
                        <Check className="w-6 h-6 text-primary-foreground" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[14px] text-muted-foreground">Selected</p>
                        <p className="font-medium">{selectedSide.name}</p>
                      </div>
                    </div>
                  </Card>
                )}
              </>
            )}

            {/* Step 2: Choose Entrees */}
            {step === 2 && (
              <>
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3>Choose {maxEntrees} Entree{maxEntrees > 1 ? "s" : ""}</h3>
                    <Badge 
                      variant={selectedEntrees.length === maxEntrees ? "default" : "outline"}
                      className="text-[16px] px-4 py-2"
                    >
                      {selectedEntrees.length} / {maxEntrees}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {selectedEntrees.length === 0 
                      ? "Tap items to add to your order"
                      : selectedEntrees.length < maxEntrees
                      ? `Select ${maxEntrees - selectedEntrees.length} more to continue`
                      : "Ready to continue!"}
                  </p>
                </div>
                
                {selectedEntrees.length > 0 && (
                  <Card className="p-4 mb-6 bg-primary/5 border-primary/20">
                    <h4 className="text-[14px] text-muted-foreground mb-3">Your Selections</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedEntrees.map((entree, index) => (
                        <Badge 
                          key={`${entree.id}-${index}`}
                          variant="secondary" 
                          className="text-[14px] px-3 py-2 gap-2"
                        >
                          {entree.name}
                          <button 
                            onClick={() => handleRemoveEntree(index)}
                            className="ml-1 hover:text-destructive"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </Card>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {entrees.map((entree) => (
                    <ItemCard
                      key={entree.id}
                      name={entree.name}
                      image={entree.image}
                      premium={entree.id === "5"}
                      onClick={() => handleSelectEntree(entree)}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
              <>
                <h3 className="mb-6">Review Your Order</h3>
                <Card className="p-6">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-muted-foreground mb-3">Side</h4>
                      <div className="flex items-center gap-4">
                        <img 
                          src={selectedSide?.image} 
                          alt={selectedSide?.name}
                          className="w-20 h-20 object-cover rounded"
                        />
                        <span>{selectedSide?.name}</span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-muted-foreground mb-3">Entrees</h4>
                      <div className="space-y-3">
                        {selectedEntrees.map((entree, index) => (
                          <div key={`${entree.id}-${index}`} className="flex items-center gap-4">
                            <img 
                              src={entree.image} 
                              alt={entree.name}
                              className="w-20 h-20 object-cover rounded"
                            />
                            <span>{entree.name}</span>
                            {entree.id === "5" && (
                              <Badge variant="destructive">+$1.30</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t pt-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4>Quantity</h4>
                        <QuantityStepper value={quantity} onChange={setQuantity} />
                      </div>
                      <div className="flex items-center justify-between text-[24px]">
                        <span>Total</span>
                        <span>${calculateTotal().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="border-t p-6 bg-white shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
          <div className="flex items-center gap-4">
            {step > 1 && (
              <button 
                className="h-16 px-8 text-lg font-medium rounded-xl border-2 border-gray-300 bg-white hover:bg-gray-50 transition-all duration-300 hover:scale-105"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              >
                Back
              </button>
            )}
            {step < 3 ? (
              <button 
                className="flex-1 h-16 text-xl font-bold rounded-xl bg-gradient-to-r from-[#C8102E] to-[#A00E25] text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                onClick={handleNext}
                disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
              >
                {step === 1 ? `Continue with ${selectedSide?.name || 'Side'}` : `Continue (${selectedEntrees.length}/${maxEntrees} selected)`}
              </button>
            ) : (
              <button 
                className="flex-1 h-16 text-xl font-bold rounded-xl bg-gradient-to-r from-[#C8102E] to-[#A00E25] text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                onClick={handleAddToCartClick}
              >
                Add to Cart • ${calculateTotal().toFixed(2)}
              </button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

