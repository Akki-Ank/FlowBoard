"use client";

import { WORKSPACE_THEME_COLORS } from "@flowboard/shared";
import { Label } from "@/components/ui/label";
import { cn } from "@/utils";

interface ThemeColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  ringOffsetClass?: string;
}

export function ThemeColorPicker({
  value,
  onChange,
  ringOffsetClass = "ring-offset-popover",
}: ThemeColorPickerProps) {
  return (
    <div className="space-y-1.5">
      <Label>Theme color</Label>
      <div className="flex gap-2">
        {WORKSPACE_THEME_COLORS.map((color) => (
          <button
            type="button"
            key={color}
            onClick={() => onChange(color)}
            aria-pressed={value === color}
            aria-label={`Theme color ${color}`}
            className={cn(
              "size-7 rounded-full ring-offset-2 transition-all",
              ringOffsetClass,
              value === color && "ring-2 ring-foreground",
            )}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
}
