/**
 * @fileoverview Rewards redemption sheet for kiosk.
 * Shows available rewards, costs, and applies selected rewards to the order.
 * @module components/kiosk/RewardsSheet
 */

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Gift, Sparkles, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import { useMemo } from "react";

type RewardType = "bowl" | "crab-rangoon";

interface RewardDefinition {
  id: RewardType;
  title: string;
  subtitle: string;
  cost: number;
  requiresItem: string;
}

const rewards: RewardDefinition[] = [
  {
    id: "bowl",
    title: "Free Bowl",
    subtitle: "Redeem for any Bowl combo",
    cost: 10_000,
    requiresItem: "Bowl in your cart",
  },
  {
    id: "crab-rangoon",
    title: "Free Crab Rangoons",
    subtitle: "Redeem for Cream Cheese Rangoon (3)",
    cost: 5_000,
    requiresItem: "Rangoons in your cart",
  },
];

interface RewardsSheetProps {
  open: boolean;
  onClose: () => void;
  currentPoints: number;
  onRedeem: (reward: RewardType) => void;
  appliedRewards?: RewardType[];
}

/**
 * Rewards redemption sheet for kiosk users.
 * Displays available rewards, eligibility, and applies selected reward to cart.
 *
 * @param {RewardsSheetProps} props - Component props.
 * @returns {JSX.Element} The rewards redemption UI.
 */
export function RewardsSheet({ open, onClose, currentPoints, onRedeem, appliedRewards = [] }: RewardsSheetProps) {
  const { currentLang } = useLanguage();
  const { highContrast, colorBlindMode, textSize } = useAccessibility();

  const sheetClasses = useMemo(
    () =>
      [
        "kiosk",
        highContrast ? "high-contrast" : "",
        colorBlindMode ? "color-blind" : "",
        `text-size-${textSize}`,
      ]
        .filter(Boolean)
        .join(" "),
    [highContrast, colorBlindMode, textSize]
  );

  const dynamicTranslations: Record<string, Record<string, string>> = {
    "Rewards": { es: "Recompensas", fr: "Récompenses", zh: "奖励" },
    "Redeem your points for free items. Items must already be in your cart to apply a reward.": {
      es: "Canjea tus puntos por artículos gratis. Los artículos deben estar en tu carrito para aplicar una recompensa.",
      fr: "Utilisez vos points pour des articles gratuits. Les articles doivent déjà être dans votre panier pour appliquer une récompense.",
      zh: "使用积分兑换免费商品。必须先将商品加入购物车才能应用奖励。",
    },
    "Your Points": { es: "Tus Puntos", fr: "Vos Points", zh: "您的积分" },
    "Close": { es: "Cerrar", fr: "Fermer", zh: "关闭" },
    "Cost": { es: "Costo", fr: "Coût", zh: "花费" },
    "Requirement": { es: "Requisito", fr: "Exigence", zh: "要求" },
    "Rewards applied": { es: "Recompensas aplicadas", fr: "Récompenses appliquées", zh: "已应用奖励" },
    "Reward Applied": { es: "Recompensa aplicada", fr: "Récompense appliquée", zh: "奖励已应用" },
    "Redeem": { es: "Canjear", fr: "Échanger", zh: "兑换" },
    "Not enough points": { es: "Puntos insuficientes", fr: "Pas assez de points", zh: "积分不足" },
  };

  const translate = (text: string) => {
    if (currentLang === "en") return text;
    return dynamicTranslations[text]?.[currentLang] || text;
  };

  const translateRewardTitle = (id: RewardType, fallback: string) => {
    const map: Record<RewardType, Record<string, string>> = {
      bowl: { es: "Tazón Gratis", fr: "Bol Gratuit", zh: "免费碗" },
      "crab-rangoon": { es: "Rangoons de Cangrejo Gratis", fr: "Rangoons de Crabe Gratuits", zh: "免费蟹角" },
    };
    if (currentLang === "en") return fallback;
    return map[id]?.[currentLang] || fallback;
  };

  const translateRewardSubtitle = (id: RewardType, fallback: string) => {
    const map: Record<RewardType, Record<string, string>> = {
      bowl: {
        es: "Canjea por cualquier tazón",
        fr: "Échangez pour n'importe quel bol",
        zh: "可兑换任意碗",
      },
      "crab-rangoon": {
        es: "Canjea por Rangoon de Queso Crema (3)",
        fr: "Échange pour des Rangoons au fromage (3)",
        zh: "可兑换奶酪蟹角（3个）",
      },
    };
    if (currentLang === "en") return fallback;
    return map[id]?.[currentLang] || fallback;
  };

  const translateRequirement = (text: string) => {
    if (currentLang === "en") return text;
    const map: Record<string, string> = {
      "Bowl in your cart": currentLang === "es" ? "Tazón en tu carrito" : currentLang === "fr" ? "Bol dans votre panier" : "购物车中需要有碗",
      "Rangoons in your cart": currentLang === "es" ? "Rangoons en tu carrito" : currentLang === "fr" ? "Rangoons dans votre panier" : "购物车中需要有蟹角",
    };
    return map[text] || text;
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" fullPage className={`${sheetClasses} w-full h-full max-w-none p-0 flex flex-col overflow-hidden`}>
        <SheetHeader className="border-b p-6 shrink-0">
          <SheetTitle className="flex items-center gap-3 text-2xl">
            <Gift className="w-7 h-7 text-primary" /> {translate("Rewards")}
          </SheetTitle>
          <SheetDescription className="text-base">
            {translate(
              "Redeem your points for free items. Items must already be in your cart to apply a reward."
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="p-6 flex flex-col gap-6 overflow-y-auto flex-1">
          <Card className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">{translate("Your Points")}</p>
                <p className="text-2xl font-bold">{currentPoints.toLocaleString()}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onClose}>{translate("Close")}</Button>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rewards.map((reward) => {
              const alreadyApplied = appliedRewards.includes(reward.id);
              const hasPoints = currentPoints >= reward.cost;
              return (
                <Card key={reward.id} className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold">{translateRewardTitle(reward.id, reward.title)}</p>
                      <p className="text-sm text-muted-foreground">{translateRewardSubtitle(reward.id, reward.subtitle)}</p>
                    </div>
                    <Sparkles className="w-6 h-6 text-primary" />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span>{translate("Cost")}</span>
                    <span className="font-semibold">{reward.cost.toLocaleString()} pts</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{translate("Requirement")}</span>
                    <span className="font-medium text-foreground">{translateRequirement(reward.requiresItem)}</span>
                  </div>
                  <Button
                    disabled={!hasPoints || alreadyApplied}
                    onClick={() => onRedeem(reward.id)}
                    className="mt-2"
                  >
                    {alreadyApplied ? translate("Reward Applied") : hasPoints ? translate("Redeem") : translate("Not enough points")}
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
