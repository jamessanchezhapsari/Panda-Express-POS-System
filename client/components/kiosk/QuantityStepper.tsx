import { Button } from "../ui/button";
import { Minus, Plus } from "lucide-react";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export function QuantityStepper({ value, onChange, min = 1, max = 10 }: QuantityStepperProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="lg"
        className="h-12 w-12 rounded-full flex items-center justify-center"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
      >
        <Minus className="w-5 h-5" />
      </Button>
      <span className="text-2xl font-medium min-w-[3ch] text-center" data-i18n>{value}</span>
      <Button
        variant="outline"
        size="lg"
        className="h-12 w-12 rounded-full flex items-center justify-center"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        <Plus className="w-5 h-5" />
      </Button>
    </div>
  );
}
