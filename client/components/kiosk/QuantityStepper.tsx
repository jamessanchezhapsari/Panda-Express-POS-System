/**
 * @fileoverview Quantity stepper component for item counts.
 * Provides increment/decrement buttons with keyboard support.
 * @module components/kiosk/QuantityStepper
 */

import { Button } from "../ui/button";
import { Minus, Plus } from "lucide-react";

/**
 * Props for the QuantityStepper component.
 * @interface QuantityStepperProps
 */
interface QuantityStepperProps {
  /** Current quantity value. */
  value: number;
  /** Handler when value changes. */
  onChange: (value: number) => void;
  /** Minimum allowed value. */
  min?: number;
  /** Maximum allowed value. */
  max?: number;
  /** Accessibility label. */
  label?: string;
}

/**
 * Quantity stepper with plus/minus buttons.
 * Supports keyboard navigation for accessibility.
 *
 * @param {QuantityStepperProps} props - Component props.
 * @returns {JSX.Element} The quantity stepper.
 */
export function QuantityStepper({ value, onChange, min = 1, max = 10, label = "Quantity" }: QuantityStepperProps) {
  const handleKeyDown = (e: React.KeyboardEvent, delta: number) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(max, value + 1));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(min, value - 1));
    }
  };

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label={label}
    >
      <Button
        variant="outline"
        size="lg"
        className="h-12 w-12 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        onClick={() => onChange(Math.max(min, value - 1))}
        onKeyDown={(e) => handleKeyDown(e, -1)}
        disabled={value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <Minus className="w-5 h-5" aria-hidden="true" />
      </Button>
      <span
        className="text-2xl font-medium min-w-[3ch] text-center"
        data-i18n
        aria-live="polite"
        aria-atomic="true"
      >
        {value}
      </span>
      <Button
        variant="outline"
        size="lg"
        className="h-12 w-12 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        onClick={() => onChange(Math.min(max, value + 1))}
        onKeyDown={(e) => handleKeyDown(e, 1)}
        disabled={value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <Plus className="w-5 h-5" aria-hidden="true" />
      </Button>
    </div>
  );
}
