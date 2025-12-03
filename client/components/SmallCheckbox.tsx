import { Check } from "lucide-react";

interface SmallCheckboxProps {
  checked: boolean;
  onCheckedChange: () => void;
}

export function SmallCheckbox({ checked, onCheckedChange }: SmallCheckboxProps) {
  return (
    <button
      type="button"
      onClick={onCheckedChange}
      className="flex items-center justify-center transition-colors"
      style={{ minWidth: '44px', minHeight: '44px', width: '44px', height: '44px' }}
    >
      <div className={`
        w-6 h-6 rounded border flex items-center justify-center transition-colors
        ${checked 
          ? 'bg-primary border-primary' 
          : 'bg-background border-border hover:border-primary/50'
        }
      `}>
        {checked && (
          <Check className="w-4 h-4 text-primary-foreground" strokeWidth={3} />
        )}
      </div>
    </button>
  );
}
