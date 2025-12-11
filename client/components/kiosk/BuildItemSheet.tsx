/**
 * @fileoverview Combo builder sheet for kiosk ordering.
 * Allows users to select sides and entrees for combo meals.
 * @module components/kiosk/BuildItemSheet
 */

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { ItemCard } from "./ItemCard";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { Card } from "../ui/card";
import { QuantityStepper } from "./QuantityStepper";
import { Badge } from "../ui/badge";
import { Check, Minus, Plus } from "lucide-react";
import { Product } from "../../types";
import { getMenuItemsByCategory, isPremiumMenuItem } from "@/data/kioskItems";
import { calculateComboPrice } from "@/utils/premiumCalculations";
import { useLanguage } from "../../contexts/LanguageContext";
import { useAccessibility } from "../../contexts/AccessibilityContext";
import { useTextToSpeech } from "../../contexts/TextToSpeechContext";
import { API_ENDPOINTS } from "@/config";
import { authFetch } from "@/utils/authFetch";
import { translatePage, getTranslatedText } from "@/utils/translate";

/**
 * Configuration describing a combo type option returned by the API.
 */
interface ComboType {
  /** Unique identifier for the combo type. */
  id: number;
  /** Display name shown to guests. */
  name: string;
  /** Number of entrees the combo includes. */
  num_entrees: number;
  /** Number of sides the combo includes. */
  num_sides: number;
  /** Base price of the combo before upgrades. */
  base_price: number;
}

/**
 * Props for the kiosk build-item sheet.
 */
interface BuildItemSheetProps {
  /** Whether the sheet is currently open. */
  open: boolean;
  /** Callback to close the sheet. */
  onClose: () => void;
  /** Combo type selected by the user. */
  comboType: "bowl" | "plate" | "bigger-plate" | "family-meal";
  /** Handler invoked when the user confirms their selections. */
  onAddToCart: (selections: ComboSelection) => void;
  prePopulatedSides?: Product[];
  prePopulatedEntrees?: Product[];
  /** Optional override to force the combo price (e.g., rewards at $0). */
  rewardPriceOverride?: number;
}

/**
 * Selected sides, entrees, and quantity for a combo order.
 */
export interface ComboSelection {
  /** Legacy single-side field used by older flows. */
  side?: Product; // for backward compatibility
  /** Collection of sides when multiple selections are supported. */
  sides?: Product[]; // support multi-side combos (family meal)
  /** Entrees chosen for the combo. */
  entrees: Product[];
  /** Quantity of the configured combo to add. */
  quantity: number;
}

// Translation dictionary for dynamic strings
const dynamicTranslations: Record<string, Record<string, string>> = {
  "Choose Your Side": { es: "Elige tu Lado", fr: "Choisissez votre Côté", zh: "选择你的配菜" },
  "Select one option to continue": { es: "Selecciona una opción para continuar", fr: "Sélectionnez une option pour continuer", zh: "选择一个选项以继续" },
  "Choose 1 Entree": { es: "Elige 1 Entrada", fr: "Choisissez 1 Plat Principal", zh: "选择1个主菜" },
  "Choose 2 Entrees": { es: "Elige 2 Entradas", fr: "Choisissez 2 Plats Principaux", zh: "选择2个主菜" },
  "Choose 3 Entrees": { es: "Elige 3 Entradas", fr: "Choisissez 3 Plats Principaux", zh: "选择3个主菜" },
  "Tap items to add to your order": { es: "Toca elementos para agregar a tu pedido", fr: "Appuyez sur les articles pour les ajouter à votre commande", zh: "点击项目添加到您的订单" },
  "Select 1 more to continue": { es: "Selecciona 1 más para continuar", fr: "Sélectionnez 1 de plus pour continuer", zh: "选择1个以上继续" },
  "Select 2 more to continue": { es: "Selecciona 2 más para continuar", fr: "Sélectionnez 2 de plus pour continuer", zh: "选择2个以上继续" },
  "Ready to continue!": { es: "¡Listo para continuar!", fr: "Prêt à continuer!", zh: "准备好继续了!" },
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
  "selected": { es: "seleccionado", fr: "sélectionné", zh: "已选" },
  "of": { es: "de", fr: "de", zh: "的" },
  "entrees": { es: "entradas", fr: "plats principaux", zh: "主菜" },
  "entree": { es: "entrada", fr: "plat principal", zh: "主菜" },
  "Half & Half": { es: "Mitad y Mitad", fr: "Moitié-Moitié", zh: "各半" },
  "Select 1 side or tap 2 different sides for Half & Half": { es: "Selecciona 1 lado o toca 2 lados diferentes para Mitad y Mitad", fr: "Sélectionnez 1 côté ou appuyez sur 2 côtés différents pour Moitié-Moitié", zh: "选择1个配菜或点击2个不同配菜各半" },
  "Tap another side for Half & Half, or continue with full side": { es: "Toca otro lado para Mitad y Mitad, o continúa con lado completo", fr: "Appuyez sur un autre côté pour Moitié-Moitié, ou continuez avec côté complet", zh: "点击另一个配菜各半，或继续全份" },
  "Half & Half selected! Tap a side to remove it": { es: "¡Mitad y Mitad seleccionado! Toca un lado para quitarlo", fr: "Moitié-Moitié sélectionné! Appuyez sur un côté pour le retirer", zh: "各半已选择！点击配菜移除" },
  "Full": { es: "Completo", fr: "Complet", zh: "全份" },
  "Half": { es: "Mitad", fr: "Moitié", zh: "半份" },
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

export function BuildItemSheet({ open, onClose, comboType, onAddToCart, prePopulatedSides, prePopulatedEntrees, rewardPriceOverride }: BuildItemSheetProps) {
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
  const { textToSpeechEnabled, speak } = useTextToSpeech();

  // Track click state for TTS double-click behavior
  const clickCountRef = useRef<Record<string, number>>({});
  const clickTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  const accessibilityClasses = [
    "kiosk",
    highContrast ? "high-contrast" : "",
    colorBlindMode ? "color-blind" : "",
    `text-size-${textSize}`
  ].filter(Boolean).join(" ");

  // Pre-populate selections when opening with upgrade data
  useEffect(() => {
    if (open && (prePopulatedSides || prePopulatedEntrees)) {
      if (prePopulatedSides && prePopulatedSides.length > 0) {
        setSelectedSides(prePopulatedSides);
        // If side is pre-populated, skip to entrees step
        setStep(2);
      }
      if (prePopulatedEntrees && prePopulatedEntrees.length > 0) {
        setSelectedEntrees(prePopulatedEntrees);
      }
    }
  }, [open, prePopulatedSides, prePopulatedEntrees]);

  // Load menu items and combo types on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const comboRes = await authFetch(API_ENDPOINTS.COMBO.TYPES, { credentials: "include" });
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

  // When the sheet opens or language changes, ask the page translator
  // to translate any elements inside this dialog (product names etc.).
  useEffect(() => {
    if (!open || loading || currentLang === "en") return;
    const timeout = setTimeout(() => {
      try {
        translatePage(currentLang);
      } catch (err) {
        console.error("Error running translatePage in BuildItemSheet:", err);
      }
    }, 20); // small delay to ensure freshly rendered cards exist
    return () => clearTimeout(timeout);
  }, [open, loading, currentLang, sides.length, entrees.length, step, comboType]);

  // Find the current combo config
  const defaultComboMap: Record<
    "bowl" | "plate" | "bigger-plate" | "family-meal",
    { name: string; base_price: number; num_entrees: number; num_sides: number }
  > = {
    "bowl": { name: "Bowl", base_price: 8.3, num_entrees: 1, num_sides: 1 },
    "plate": { name: "Plate", base_price: 11, num_entrees: 2, num_sides: 1 },
    "bigger-plate": { name: "Bigger Plate", base_price: 13.4, num_entrees: 3, num_sides: 1 },
    "family-meal": { name: "Family Meal", base_price: 38, num_entrees: 3, num_sides: 2 },
  };

  const comboConfig =
    comboTypes.find(
      (ct) => ct.name.toLowerCase().replace(/ /g, "-") === comboType,
    ) || defaultComboMap[comboType];

  const maxEntrees = comboConfig.num_entrees;
  const currentProgress = (step / 3) * 100;

  // Announce step changes with text-to-speech
  useEffect(() => {
    if (!open || !textToSpeechEnabled || loading) return;

    if (step === 1) {
      const sideCount = comboConfig.num_sides ?? 1;
      const sideText = sideCount === 1
        ? translateDynamicString("Side", currentLang)
        : `${sideCount} ${translateDynamicString("Sides", currentLang)}`;
      const chooseText = translateDynamicString("Choose Your Side", currentLang);
      const tapText = translateDynamicString("Tap items to add to your order", currentLang);
      speak(`${chooseText}. ${tapText}`, true, currentLang);
    } else if (step === 2) {
      const entreesNeeded = maxEntrees === 1
        ? translateDynamicString("Choose 1 Entree", currentLang)
        : maxEntrees === 2
        ? translateDynamicString("Choose 2 Entrees", currentLang)
        : translateDynamicString("Choose 3 Entrees", currentLang);
      const tapText = translateDynamicString("Tap items to add to your order", currentLang);
      speak(`${entreesNeeded}. ${tapText}`, true, currentLang);
    } else if (step === 3) {
      const reviewText = translateDynamicString("Review Your Order", currentLang);
      speak(`${reviewText}`, true, currentLang);
    }
  }, [step, open, textToSpeechEnabled, loading, speak, maxEntrees, comboConfig.num_sides, currentLang]);

  // Check if we're in Half & Half mode
  const isHalfAndHalf = (comboConfig.num_sides ?? 1) <= 1 && selectedSides.length === 2;

  const handleSelectSide = (side: Product) => {
    // If TTS is disabled, perform action immediately
    if (!textToSpeechEnabled) {
      const maxSides = comboConfig.num_sides ?? 1;

      if (maxSides <= 1) {
        // Check if this side is already selected
        const existingIndex = selectedSides.findIndex(s => s.id === side.id);
        if (existingIndex >= 0) {
          // If already selected, remove it (toggle off)
          setSelectedSides(selectedSides.filter(s => s.id !== side.id));
        } else if (selectedSides.length < 2) {
          // Add as new half & half selection (up to 2)
          setSelectedSides([...selectedSides, side]);
        } else {
          // Already have 2 sides, replace the second one
          const newSides = [selectedSides[0], side];
          setSelectedSides(newSides);
        }
        return;
      }

      // For Family Meal keep existing behavior
      if (selectedSides.length < maxSides) {
        setSelectedSides([...selectedSides, side]);
      } else {
        const newSides = [...selectedSides];
        newSides[newSides.length - 1] = side;
        setSelectedSides(newSides);
      }
      return;
    }

    // TTS is enabled: implement double-click behavior
    const itemKey = `side-${side.id}`;
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      if (currentLang === "en") {
        speak(side.name, true, currentLang);
      } else {
        getTranslatedText(side.name, currentLang).then(translatedName => {
          console.log(`[BuildItemSheet] Speaking side: "${side.name}" -> "${translatedName}" in ${currentLang}`);
          speak(translatedName, true, currentLang);
        });
      }

      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }

      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;

      const maxSides = comboConfig.num_sides ?? 1;

      // Perform the action - For Bowl/Plate/Bigger Plate, allow Half & Half
      if (maxSides <= 1) {
        // Check if this side is already selected
        const existingIndex = selectedSides.findIndex(s => s.id === side.id);
        if (existingIndex >= 0) {
          // If already selected, remove it (toggle off)
          setSelectedSides(selectedSides.filter(s => s.id !== side.id));
        } else if (selectedSides.length < 2) {
          // Add as new half & half selection (up to 2)
          setSelectedSides([...selectedSides, side]);
        } else {
          // Already have 2 sides, replace the second one
          const newSides = [selectedSides[0], side];
          setSelectedSides(newSides);
        }
      } else if (selectedSides.length < maxSides) {
        setSelectedSides([...selectedSides, side]);
      } else {
        const newSides = [...selectedSides];
        newSides[newSides.length - 1] = side;
        setSelectedSides(newSides);
      }

      // Announce simple status
      if (currentLang === "en") {
        const message = selectedSides.length === 1 ? "Half & Half" : "Side added";
        speak(message, true, currentLang);
      } else {
        const msgKey = selectedSides.length === 1 ? "Half & Half" : "Side added";
        getTranslatedText(msgKey, currentLang).then(translatedMessage => {
          speak(translatedMessage, true, currentLang);
        });
      }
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
    // If TTS is disabled, perform action immediately
    if (!textToSpeechEnabled) {
      if (selectedEntrees.length < maxEntrees) {
        setSelectedEntrees([...selectedEntrees, entree]);
      } else {
        const newEntrees = [...selectedEntrees];
        newEntrees[newEntrees.length - 1] = entree;
        setSelectedEntrees(newEntrees);
      }
      return;
    }

    // TTS is enabled: implement double-click behavior
    const itemKey = `entree-${entree.id}`;
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      if (currentLang === "en") {
        speak(entree.name, true, currentLang);
      } else {
        getTranslatedText(entree.name, currentLang).then(translatedName => {
          console.log(`[BuildItemSheet] Speaking entree: "${entree.name}" -> "${translatedName}" in ${currentLang}`);
          speak(translatedName, true, currentLang);
        });
      }

      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }

      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;

      // Calculate the new count BEFORE performing the action
      let newCount: number;
      if (selectedEntrees.length < maxEntrees) {
        newCount = selectedEntrees.length + 1;
      } else {
        newCount = maxEntrees;
      }

      // Perform the action
      if (selectedEntrees.length < maxEntrees) {
        setSelectedEntrees([...selectedEntrees, entree]);
      } else {
        const newEntrees = [...selectedEntrees];
        newEntrees[newEntrees.length - 1] = entree;
        setSelectedEntrees(newEntrees);
      }

      // Announce with count
      if (currentLang === "en") {
        const message = `Entree added, ${newCount} of ${maxEntrees} items selected`;
        speak(message, true, currentLang);
      } else {
        Promise.all([
          getTranslatedText("Entree added", currentLang),
          getTranslatedText("of", currentLang),
          getTranslatedText("items selected", currentLang)
        ]).then(([addedText, ofText, selectedText]) => {
          const message = `${addedText}, ${newCount} ${ofText} ${maxEntrees} ${selectedText}`;
          speak(message, true, currentLang);
        });
      }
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

  const canProceedStep1 = (comboConfig.num_sides && comboConfig.num_sides > 1)
    ? selectedSides.length === comboConfig.num_sides
    : selectedSides.length >= 1 && selectedSides.length <= 2; // Allow 1 (full) or 2 (half & half) sides
  const canProceedStep2 = selectedEntrees.length === maxEntrees;

  // Announce entree selection progress
  useEffect(() => {
    if (textToSpeechEnabled && step === 2 && selectedEntrees.length > 0) {
      const count = selectedEntrees.length;
      const entreePlural = count === 1
        ? translateDynamicString("entree", currentLang)
        : translateDynamicString("entrees", currentLang);
      const message = `${count} ${translateDynamicString("of", currentLang)} ${maxEntrees} ${entreePlural} ${translateDynamicString("selected", currentLang)}`;
      speak(message, true, currentLang);
    }
  }, [selectedEntrees.length, textToSpeechEnabled, step, maxEntrees, currentLang, speak]);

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

  // TTS-aware wrapper for Add to Cart button
  const handleAddToCartWithTTS = () => {
    const total = calculateTotal();
    const addToCartText = translateDynamicString("Add to Cart", currentLang);
    const totalText = translateDynamicString("Total", currentLang);
    const buttonText = `${addToCartText}. ${totalText}: $${total.toFixed(2)}`;

    // If TTS is disabled, perform action immediately
    if (!textToSpeechEnabled) {
      handleAddToCartClick();
      return;
    }

    // TTS is enabled: implement double-click behavior
    const itemKey = 'add-to-cart-button';
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      speak(buttonText, true, currentLang);

      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }

      // Set timeout to reset click count
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      // Second click: perform the action
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      handleAddToCartClick();
    }
  };

  // TTS-aware wrapper for Continue/Next button
  const handleNextWithTTS = () => {
    const canProceed = step === 1 ? canProceedStep1 : canProceedStep2;
    if (!canProceed) return;

    const continueText = translateDynamicString("Continue", currentLang);
    const buttonText = step === 1
      ? continueText
      : `${continueText}. ${selectedEntrees.length} ${translateDynamicString("of", currentLang)} ${maxEntrees} ${translateDynamicString("selected", currentLang)}`;

    // If TTS is disabled, perform action immediately
    if (!textToSpeechEnabled) {
      handleNext();
      return;
    }

    // TTS is enabled: implement double-click behavior
    const itemKey = 'continue-button';
    const currentCount = clickCountRef.current[itemKey] || 0;
    clickCountRef.current[itemKey] = currentCount + 1;

    if (clickCountRef.current[itemKey] === 1) {
      speak(buttonText, true, currentLang);

      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }

      // Set timeout to reset click count
      clickTimeoutRef.current[itemKey] = setTimeout(() => {
        clickCountRef.current[itemKey] = 0;
      }, 500);
    } else if (clickCountRef.current[itemKey] === 2) {
      // Second click: perform the action
      if (clickTimeoutRef.current[itemKey]) {
        clearTimeout(clickTimeoutRef.current[itemKey]);
      }
      clickCountRef.current[itemKey] = 0;
      handleNext();
    }
  };

  const calculateTotal = () => {
    const base_price = rewardPriceOverride !== undefined ? rewardPriceOverride : Number(comboConfig.base_price);
    const priceWithPremium = calculateComboPrice(base_price, selectedEntrees);
    return priceWithPremium * quantity;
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
                      <div className="flex items-center justify-between">
                        <h3 className="mb-0.5 text-sm">{translateDynamicString("Choose Your Side", currentLang)}{comboConfig.num_sides > 1 ? 's' : ''}</h3>
                        {isHalfAndHalf && (
                          <Badge variant="default" className="bg-[#C8102E] text-white text-xs px-2 py-0.5">
                            {translateDynamicString("Half & Half", currentLang)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {comboConfig.num_sides > 1
                          ? `${comboConfig.num_sides} selections required`
                          : translateDynamicString(
                              selectedSides.length === 0
                                ? "Select 1 side or tap 2 different sides for Half & Half"
                                : selectedSides.length === 1
                                  ? "Tap another side for Half & Half, or continue with full side"
                                  : "Half & Half selected! Tap a side to remove it",
                              currentLang
                            )
                        }
                      </p>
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
                              is_seasonal={side.is_seasonal}
                              onClick={() => handleSelectSide(side)}
                            />
                            {isSelected && comboConfig.num_sides > 1 && (
                              <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 z-20">
                                <div className="bg-white rounded-full shadow-lg flex items-center justify-between w-[150px] px-3 py-1.5">
                                  <button
                                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                                    onClick={(e) => { e.stopPropagation(); decrementSide(side); }}
                                    aria-label={`Decrease ${side.name}`}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <div className="w-12 h-12 rounded-full bg-[#C8102E] text-white flex items-center justify-center font-semibold text-xl tracking-wide">
                                    {count}
                                  </div>
                                  <button
                                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                                    onClick={(e) => { e.stopPropagation(); incrementSide(side); }}
                                    aria-label={`Increase ${side.name}`}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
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
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                      {entrees.map((entree) => {
                        const count = selectedEntrees.filter(e => e.id === entree.id).length;
                        const isSelected = count > 0;
                        const premium = isPremiumMenuItem(entree);
                        return (
                          <div key={entree.id} className="relative">
                            <ItemCard
                              name={entree.name}
                              displayName={getTranslatedProductName(entree.name, currentLang)}
                              image={entree.image}
                              selected={isSelected}
                              premium={premium}
                              premium_charge={entree.premium_charge}
                              is_seasonal={entree.is_seasonal}
                              onClick={() => handleSelectEntree(entree)}
                            />
                            {isSelected && maxEntrees > 1 && (
                              <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 z-20">
                                <div className="bg-white rounded-full shadow-lg flex items-center justify-between w-[150px] px-3 py-1.5">
                                  <button
                                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                                    onClick={(e) => { e.stopPropagation(); decrementEntree(entree); }}
                                    aria-label={`Decrease ${entree.name}`}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <div className="w-12 h-12 rounded-full bg-[#C8102E] text-white flex items-center justify-center font-semibold text-xl tracking-wide">
                                    {count}
                                  </div>
                                  <button
                                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                                    onClick={(e) => { e.stopPropagation(); incrementEntree(entree); }}
                                    aria-label={`Increase ${entree.name}`}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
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
                <h3 className="mb-3 text-lg font-semibold">{translateDynamicString("Review Your Order", currentLang)}</h3>
                <Card className="p-4 space-y-4 text-base">
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-muted-foreground text-sm font-medium uppercase tracking-wide">{translateDynamicString("Side", currentLang)}</h4>
                        {isHalfAndHalf && (
                          <Badge variant="default" className="bg-[#C8102E] text-white text-xs px-2 py-0.5">
                            {translateDynamicString("Half & Half", currentLang)}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {selectedSides.map((s, i) => (
                          <div key={`${s.id}-${i}`} className="flex items-center gap-2">
                            <img
                              src={s.image}
                              alt={s.name}
                              className="w-16 h-16 object-cover rounded"
                            />
                            <div className="flex flex-col">
                              <span data-i18n className="text-base font-medium">{s.name || ""}</span>
                              {isHalfAndHalf && (
                                <span className="text-xs text-muted-foreground">({translateDynamicString("Half", currentLang)})</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-muted-foreground text-sm mb-2 font-medium uppercase tracking-wide">{translateDynamicString("Entrees", currentLang)}</h4>
                      <div className="space-y-2">
                        {Object.values(selectedEntrees.reduce((acc: Record<string, { entree: any; count: number }>, entree) => {
                          const key = String(entree.id);
                          if (!acc[key]) acc[key] = { entree, count: 0 };
                          acc[key].count += 1;
                          return acc;
                        }, {})).map(({ entree, count }) => (
                          <div key={entree.id} className="flex items-center gap-3">
                            <img
                              src={entree.image}
                              alt={entree.name}
                              className="w-16 h-16 object-cover rounded"
                            />
                            <div className="flex-1 flex items-center gap-2">
                              <span data-i18n className="text-base font-medium">{entree.name}</span>
                              <span className="text-sm text-muted-foreground">x{count}</span>
                              {isPremiumMenuItem(entree) && (
                                <Badge variant="default" className="text-sm px-3 py-0.5">
                                  +${(entree.premium_charge || 1.3).toFixed(2)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t pt-2">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium">{translateDynamicString("Quantity", currentLang)}</h4>
                        <QuantityStepper value={quantity} onChange={setQuantity} />
                      </div>
                      <div className="flex items-center justify-between text-2xl font-semibold">
                        <span>{translateDynamicString("Total", currentLang)}</span>
                        <span>${calculateTotal().toFixed(2)}</span>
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
              onClick={handleNextWithTTS}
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
              onClick={handleAddToCartWithTTS}
            >
              {translateDynamicString("Add to Cart", currentLang)} • ${calculateTotal().toFixed(2)}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
