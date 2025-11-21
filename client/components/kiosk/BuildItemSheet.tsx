import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { ItemCard } from "./ItemCard";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { Card } from "../ui/card";
import { QuantityStepper } from "./QuantityStepper";
import { Badge } from "../ui/badge";
import { X, Check, Minus, Plus } from "lucide-react";
import { Product } from "../../types";
import { getMenuItemsByCategory } from "@/data/kioskItems";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { API_ENDPOINTS } from "@/config";

interface ComboType {
  id: number;
  name: string;
  num_entrees: number;
  num_sides: number;
  base_price: number;
}

interface BuildItemSheetProps {
  open: boolean;
  onClose: () => void;
  comboType: "bowl" | "plate" | "bigger-plate" | "family-meal";
  onAddToCart: (selections: ComboSelection) => void;
}

export interface ComboSelection {
  side?: Product; // for backward compatibility
  sides?: Product[]; // support multi-side combos (family meal)
  entrees: Product[];
  quantity: number;
}

// Translation dictionary for dynamic strings
const dynamicTranslations: Record<string, Record<string, string>> = {
  "Choose Your Side": { es: "Elige tu Lado", fr: "Choisissez votre Côté", zh: "选择你的配菜" },
  "Select one option to continue": { es: "Selecciona una opción para continuar", fr: "Sélectionnez une option pour continuer", zh: "选择一个选项以继续" },
  "Selected": { es: "Seleccionado", fr: "Sélectionné", zh: "已选择" },
  "Choose 1 Entree": { es: "Elige 1 Entrada", fr: "Choisissez 1 Plat Principal", zh: "选择1个主菜" },
  "Choose 2 Entrees": { es: "Elige 2 Entradas", fr: "Choisissez 2 Plats Principaux", zh: "选择2个主菜" },
  "Choose 3 Entrees": { es: "Elige 3 Entradas", fr: "Choisissez 3 Plats Principaux", zh: "选择3个主菜" },
  "Tap items to add to your order": { es: "Toca elementos para agregar a tu pedido", fr: "Appuyez sur les articles pour les ajouter à votre commande", zh: "点击项目添加到您的订单" },
  "Select 1 more to continue": { es: "Selecciona 1 más para continuar", fr: "Sélectionnez 1 de plus pour continuer", zh: "选择1个以上继续" },
  "Select 2 more to continue": { es: "Selecciona 2 más para continuar", fr: "Sélectionnez 2 de plus pour continuer", zh: "选择2个以上继续" },
  "Ready to continue!": { es: "¡Listo para continuar!", fr: "Prêt à continuer!", zh: "准备好继续了!" },
  "Selections": { es: "Selecciones", fr: "Sélections", zh: "选择" },
  "Side": { es: "Lado", fr: "Côté", zh: "配菜" },
  "Entrees": { es: "Entradas", fr: "Plats Principaux", zh: "主菜" },
  "Review": { es: "Revisar", fr: "Examiner", zh: "审查" },
  "Review Your Order": { es: "Revisa tu Pedido", fr: "Examinez votre Commande", zh: "查看你的订单" },
  "Quantity": { es: "Cantidad", fr: "Quantité", zh: "数量" },
  "Total": { es: "Total", fr: "Total", zh: "总计" },
  "Build Your": { es: "Construye tu", fr: "Construire votre", zh: "构建你的" },
  "Cancel": { es: "Cancelar", fr: "Annuler", zh: "取消" },
  "Back": { es: "Atrás", fr: "Retour", zh: "返回" },
  "Continue": { es: "Continuar", fr: "Continuer", zh: "继续" },
  "Add to Cart": { es: "Agregar al Carrito", fr: "Ajouter au Panier", zh: "添加到购物车" },
  "selected": { es: "seleccionado", fr: "sélectionné", zh: "已选" }
};

function translateDynamicString(text: string, lang: string): string {
  if (lang === "en") return text;
  return dynamicTranslations[text]?.[lang] || text;
}

function getTranslatedComboType(comboType: string, lang: string): string {
  const translations: Record<string, Record<string, string>> = {
    "Bowl": { es: "Tazón", fr: "Bol", zh: "碗" },
    "Plate": { es: "Plato", fr: "Assiette", zh: "盘" },
    "Bigger Plate": { es: "Plato Grande", fr: "Grande Assiette", zh: "大盘" },
    "Family Meal": { es: "Comida Familiar", fr: "Repas Familial", zh: "家庭套餐" },
  };
  if (lang === "en") return comboType;
  return translations[comboType]?.[lang] || comboType;
}

function getTranslatedProductName(productName: string, lang: string): string {
  // This would need to be implemented with actual product translations
  // For now, return the original name
  return productName;
}

export function BuildItemSheet({ open, onClose, comboType, onAddToCart }: BuildItemSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSides, setSelectedSides] = useState<Product[]>([]);
  const [selectedEntrees, setSelectedEntrees] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [sides, setSides] = useState<Product[]>([]);
  const [entrees, setEntrees] = useState<Product[]>([]);
  const [comboTypes, setComboTypes] = useState<ComboType[]>([]);
  const [loading, setLoading] = useState(true);
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();
  const accessibilityClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  // Load menu items and combo types on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const comboRes = await fetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" });
        let comboTypesData: ComboType[] = [];
        if (comboRes.ok) {
          try {
            comboTypesData = await comboRes.json();
          } catch (err) {
            const text = await comboRes.text().catch(() => "");
            console.error('Error parsing combo types JSON:', text?.slice?.(0, 500));
            comboTypesData = [];
          }
        } else {
          console.error('Failed to fetch combo types', comboRes.status);
        }

        const [sidesData, entreesData] = await Promise.all([
          getMenuItemsByCategory('side'),
          getMenuItemsByCategory('entree'),
        ]);
        setSides(sidesData);
        setEntrees(entreesData);
        setComboTypes(comboTypesData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (open) {
      loadData();
    }
  }, [open]);

  // Find the current combo config
  const defaultComboMap: Record<
    "bowl" | "plate" | "bigger-plate" | "family-meal",
    { name: string; base_price: number; num_entrees: number; num_sides: number }
  > = {
    bowl: { name: "Bowl", base_price: 8.3, num_entrees: 1, num_sides: 1 },
    plate: { name: "Plate", base_price: 11, num_entrees: 2, num_sides: 1 },
    "bigger-plate": { name: "Bigger Plate", base_price: 13.4, num_entrees: 3, num_sides: 1 },
    "family-meal": { name: "Family Meal", base_price: 38, num_entrees: 3, num_sides: 2 },
  };

  const comboConfig =
    comboTypes.find(
      (ct) => ct.name.toLowerCase().replace(/ /g, "-") === comboType,
    ) || defaultComboMap[comboType];

  const maxEntrees = comboConfig.num_entrees;
  const currentProgress = (step / 3) * 100;

  const handleSelectSide = (side: Product) => {
    const maxSides = comboConfig.num_sides ?? 1;
    if (maxSides <= 1) {
      setSelectedSides([side]);
      return;
    }

    // For multi-side combos, allow adding up to maxSides (allow duplicates)
    if (selectedSides.length < maxSides) {
      setSelectedSides([...selectedSides, side]);
    } else {
      // replace the last selected side if at capacity
      const newSides = [...selectedSides];
      newSides[newSides.length - 1] = side;
      setSelectedSides(newSides);
    }
  };

  const incrementSide = (side: Product) => {
    const maxSides = comboConfig.num_sides ?? 1;
    if (selectedSides.length < maxSides) {
      setSelectedSides([...selectedSides, side]);
    }
  };

  const decrementSide = (side: Product) => {
    const idx = selectedSides.findIndex(s => s.id === side.id);
    if (idx !== -1) {
      const newSides = [...selectedSides];
      newSides.splice(idx, 1);
      setSelectedSides(newSides);
    }
  };

  const handleSelectEntree = (entree: Product) => {
    if (selectedEntrees.length < maxEntrees) {
      setSelectedEntrees([...selectedEntrees, entree]);
    } else {
      // If at max capacity, replace the last selected entree
      const newEntrees = [...selectedEntrees];
      newEntrees[newEntrees.length - 1] = entree;
      setSelectedEntrees(newEntrees);
    }
  };

  const incrementEntree = (entree: Product) => {
    if (selectedEntrees.length < maxEntrees) {
      setSelectedEntrees([...selectedEntrees, entree]);
    }
  };

  const decrementEntree = (entree: Product) => {
    const idx = selectedEntrees.findIndex(e => e.id === entree.id);
    if (idx !== -1) {
      const newEntrees = [...selectedEntrees];
      newEntrees.splice(idx, 1);
      setSelectedEntrees(newEntrees);
    }
  };

  const handleRemoveEntree = (index: number) => {
    setSelectedEntrees(selectedEntrees.filter((_, i) => i !== index));
  };

  const canProceedStep1 = (comboConfig.num_sides && comboConfig.num_sides > 1)
    ? selectedSides.length === comboConfig.num_sides
    : selectedSides.length > 0;
  const canProceedStep2 = selectedEntrees.length === maxEntrees;

  const handleNext = () => {
    if (step === 1 && canProceedStep1) {
      setStep(2);
    } else if (step === 2 && canProceedStep2) {
      setStep(3);
    }
  };

  const handleAddToCartClick = () => {
    const primarySide = selectedSides[0];
    if ((selectedSides.length > 0 || primarySide) && selectedEntrees.length === maxEntrees) {
      onAddToCart({
        side: primarySide,
        sides: selectedSides,
        entrees: selectedEntrees,
        quantity
      });
      // Reset state
      setStep(1);
      setSelectedSides([]);
      setSelectedEntrees([]);
      setQuantity(1);
    }
  };

  const calculateTotal = () => {
    const premiumCount = selectedEntrees.filter(e => e.id === "5").length;
    return (comboConfig.base_price + premiumCount * 1.30) * quantity;
  };

  const handleCloseSheet = () => {
    // Reset state when closing
    setStep(1);
    setSelectedSides([]);
    setSelectedEntrees([]);
    setQuantity(1);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleCloseSheet()}>
      <DialogContent
        className={`${accessibilityClasses} p-0 flex flex-col gap-0 overflow-hidden [&>button]:hidden min-h-0 max-h-[90vh]`}
        style={{ width: '85vw', maxWidth: '1150px', maxHeight: 'min(90vh,1200px)', height: 'auto' }}
      >
        <DialogHeader className="border-b p-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="text-lg">{translateDynamicString("Build Your", currentLang)} {getTranslatedComboType(comboConfig.name, currentLang)}</DialogTitle>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-[#C8102E] border-[#C8102E] bg-white hover:bg-red-50 text-sm"
              onClick={handleCloseSheet}
            >
              {translateDynamicString("Cancel", currentLang)}
            </Button>
          </div>
          <DialogDescription className="sr-only">
            Customize your {comboConfig.name} by selecting a side and {comboConfig.num_entrees} entree{comboConfig.num_entrees > 1 ? "s" : ""}
          </DialogDescription>
          <Progress value={currentProgress} className="h-1.5 mt-2" />
          <div className="flex flex-wrap items-center justify-between mt-2 gap-2">
            <div className={`flex items-center gap-1.5 text-xs ${step >= 1 ? "text-[#C8102E]" : "text-muted-foreground"}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                step > 1 ? "bg-[#C8102E] text-white" : step === 1 ? "bg-red-50 text-[#C8102E] border-2 border-[#C8102E]" : "bg-muted text-muted-foreground"
              }`}>
                {step > 1 ? <Check className="w-2.5 h-2.5" /> : "1"}
              </div>
              <span className="hidden sm:inline">{translateDynamicString("Side", currentLang)}</span>
            </div>
            <div className={`flex items-center gap-1.5 text-xs ${step >= 2 ? "text-[#C8102E]" : "text-muted-foreground"}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                step > 2 ? "bg-[#C8102E] text-white" : step === 2 ? "bg-red-50 text-[#C8102E] border-2 border-[#C8102E]" : "bg-muted text-muted-foreground"
              }`}>
                {step > 2 ? <Check className="w-2.5 h-2.5" /> : "2"}
              </div>
              <span className="hidden sm:inline">{translateDynamicString("Entrees", currentLang)}</span>
            </div>
            <div className={`flex items-center gap-1.5 text-xs ${step >= 3 ? "text-[#C8102E]" : "text-muted-foreground"}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                step === 3 ? "bg-red-50 text-[#C8102E] border-2 border-[#C8102E]" : "bg-muted text-muted-foreground"
              }`}>
                3
              </div>
              <span className="hidden sm:inline">{translateDynamicString("Review", currentLang)}</span>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto w-full">
          <div className="p-3 space-y-3">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8102E] mx-auto mb-2"></div>
                  <p className="text-sm text-muted-foreground">Loading menu items...</p>
                </div>
              </div>
            ) : (
              <>
                {/* Step 1: Choose Side */}
                {step === 1 && (
                  <>
                    <div className="mb-2">
                      <h3 className="mb-0.5 text-sm">{translateDynamicString("Choose Your Side", currentLang)}{comboConfig.num_sides > 1 ? 's' : ''}</h3>
                      <p className="text-muted-foreground text-xs">{comboConfig.num_sides > 1 ? `${comboConfig.num_sides} selections required` : translateDynamicString("Select one option to continue", currentLang)}</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                      {sides.map((side) => {
                        const count = selectedSides.filter(s => s.id === side.id).length;
                        const isSelected = count > 0;
                        return (
                          <div key={side.id} className="relative">
                            <ItemCard
                              name={side.name}
                              displayName={getTranslatedProductName(side.name, currentLang)}
                              image={side.image}
                              selected={isSelected}
                              showSelectedBadge={false}
                              onClick={() => handleSelectSide(side)}
                            />
                            {isSelected && comboConfig.num_sides > 1 && (
                              <div className="absolute left-1/2 -translate-x-1/2 -bottom-4 z-20 bg-white rounded-full shadow-lg flex items-center px-3 py-1 gap-3">
                                <button
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                                  onClick={(e) => { e.stopPropagation(); decrementSide(side); }}
                                  aria-label={`Decrease ${side.name}`}
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <div className="w-8 h-8 rounded-full bg-[#C8102E] text-white flex items-center justify-center font-medium">{count}</div>
                                <button
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                                  onClick={(e) => { e.stopPropagation(); incrementSide(side); }}
                                  aria-label={`Increase ${side.name}`}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {selectedSides.length > 0 && (
                      <Card className="mt-2 p-2 bg-red-50 border-[#C8102E]/30">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground">{translateDynamicString("Selected", currentLang)}</p>
                            <p className="font-medium text-xs">
                              {selectedSides.map((s, idx) => getTranslatedProductName(s.name, currentLang)).join(', ')}
                            </p>
                          </div>
                        </div>
                      </Card>
                    )}
                  </>
                )}

                {/* Step 2: Choose Entrees */}
                {step === 2 && (
                  <>
                    <div className="mb-2">
                      <div className="flex items-center justify-between mb-0.5">
                        <h3 className="text-sm">{translateDynamicString(`Choose ${maxEntrees} Entree${maxEntrees > 1 ? "s" : ""}`, currentLang)}</h3>
                        <Badge
                          variant={selectedEntrees.length === maxEntrees ? "default" : "outline"}
                          className="text-xs px-2 py-0.5"
                        >
                          {selectedEntrees.length} / {maxEntrees}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {translateDynamicString(
                          selectedEntrees.length === 0
                            ? "Tap items to add to your order"
                            : selectedEntrees.length < maxEntrees
                            ? `Select ${maxEntrees - selectedEntrees.length} more to continue`
                            : "Ready to continue!",
                          currentLang
                        )}
                      </p>
                    </div>

                    {selectedEntrees.length > 0 && (
                      <Card className="sticky top-3 z-10 p-2 mb-2 bg-red-50 border-[#C8102E]/30">
                        <div className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-[#C8102E] to-[#A00E25] flex items-center justify-center shrink-0 mt-1">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 w-full">
                              <h4 className="text-xs text-muted-foreground mb-0 flex-shrink-0">{translateDynamicString("Selections", currentLang)}</h4>
                              <div className="flex flex-wrap gap-1 items-center">
                                {selectedEntrees.map((entree, index) => (
                                  <Badge
                                    key={`${entree.id}-${index}`}
                                    variant="secondary"
                                    className="text-xs px-2 py-0.5 gap-1"
                                  >
                                    <span>{getTranslatedProductName(entree.name, currentLang)}</span>
                                    <button
                                      onClick={() => handleRemoveEntree(index)}
                                      className="ml-0.5 hover:text-destructive"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                      {entrees.map((entree) => {
                        const count = selectedEntrees.filter(e => e.id === entree.id).length;
                        const isSelected = count > 0;
                        return (
                          <div key={entree.id} className="relative">
                            <ItemCard
                              name={entree.name}
                              displayName={getTranslatedProductName(entree.name, currentLang)}
                              image={entree.image}
                              selected={isSelected}
                              showSelectedBadge={false}
                              premium={entree.id === "5"}
                              onClick={() => handleSelectEntree(entree)}
                            />
                            {isSelected && maxEntrees > 1 && (
                              <div className="absolute left-1/2 -translate-x-1/2 -bottom-4 z-20 bg-white rounded-full shadow-lg flex items-center px-3 py-1 gap-3">
                                <button
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                                  onClick={(e) => { e.stopPropagation(); decrementEntree(entree); }}
                                  aria-label={`Decrease ${entree.name}`}
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <div className="w-8 h-8 rounded-full bg-[#C8102E] text-white flex items-center justify-center font-medium">{count}</div>
                                <button
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                                  onClick={(e) => { e.stopPropagation(); incrementEntree(entree); }}
                                  aria-label={`Increase ${entree.name}`}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Step 3: Review */}
                {step === 3 && (
                  <>
                    <h3 className="mb-3 text-sm">{translateDynamicString("Review Your Order", currentLang)}</h3>
                    <Card className="p-3">
                      <div className="space-y-2">
                        <div>
                          <h4 className="text-muted-foreground text-xs mb-1">{translateDynamicString("Side", currentLang)}</h4>
                          <div className="flex items-center gap-2">
                            {selectedSides.map((s, i) => (
                              <div key={`${s.id}-${i}`} className="flex items-center gap-2">
                                <img
                                  src={s.image}
                                  alt={s.name}
                                  className="w-12 h-12 object-cover rounded"
                                />
                                <span className="text-sm">{getTranslatedProductName(s.name || "", currentLang)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-muted-foreground text-xs mb-1">{translateDynamicString("Entrees", currentLang)}</h4>
                          <div className="space-y-1">
                            {selectedEntrees.map((entree, index) => (
                              <div key={`${entree.id}-${index}`} className="flex items-center gap-2">
                                <img
                                  src={entree.image}
                                  alt={entree.name}
                                  className="w-12 h-12 object-cover rounded"
                                />
                                <span className="text-xs">{getTranslatedProductName(entree.name, currentLang)}</span>
                                {entree.id === "5" && (
                                  <Badge variant="destructive" className="text-xs">+$1.30</Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="border-t pt-2">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-xs">{translateDynamicString("Quantity", currentLang)}</h4>
                            <QuantityStepper value={quantity} onChange={setQuantity} />
                          </div>
                          <div className="flex items-center justify-between text-lg">
                            <span className="text-sm">{translateDynamicString("Total", currentLang)}</span>
                            <span className="font-bold text-sm">${calculateTotal().toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="border-t p-2 bg-card shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.1)] flex flex-wrap items-center gap-2">
          {step > 1 && (
            <Button
              variant="outline"
              size="sm"
              className="h-10 px-4 text-sm"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
            >
              {translateDynamicString("Back", currentLang)}
            </Button>
          )}
          {step < 3 ? (
            <Button
              size="sm"
              className="flex-1 h-10 text-sm shadow-lg bg-gradient-to-r from-[#C8102E] to-[#A00E25] hover:from-[#A00E25] hover:to-[#C8102E] text-white"
              onClick={handleNext}
              disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
            >
              {step === 1
                ? translateDynamicString("Continue", currentLang)
                : `${translateDynamicString("Continue", currentLang)} ${selectedEntrees.length}/${maxEntrees} ${translateDynamicString("selected", currentLang).toLowerCase()}`
              }
            </Button>
          ) : (
            <Button
              size="sm"
              className="flex-1 h-10 text-sm shadow-lg bg-gradient-to-r from-[#C8102E] to-[#A00E25] hover:from-[#A00E25] hover:to-[#C8102E] text-white"
              onClick={handleAddToCartClick}
            >
              {translateDynamicString("Add to Cart", currentLang)} • ${calculateTotal().toFixed(2)}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
