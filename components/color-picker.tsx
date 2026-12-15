"use client";

import { useEffect, useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DEFAULT_COST_TYPE_COLORS } from "@/lib/cost-type-colors";
import { normalizeHexColor } from "@/lib/hex-color";
import { cn } from "@/lib/utils";

const THEME_PRESETS = ["#534AB7", "#000000", ...DEFAULT_COST_TYPE_COLORS.filter((c) => c !== "#534AB7")];

export { normalizeHexColor } from "@/lib/hex-color";

function colorInputValue(hex: string): string {
  const normalized = normalizeHexColor(hex);
  return normalized ?? "#534AB7";
}

type ColorPickerProps = {
  value: string;
  onChange: (color: string) => void;
  id?: string;
  className?: string;
  presets?: string[];
};

export function ColorPicker({
  value,
  onChange,
  id,
  className,
  presets = THEME_PRESETS,
}: ColorPickerProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const display = colorInputValue(value);
  const [hexDraft, setHexDraft] = useState(display);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setHexDraft(colorInputValue(value));
  }, [value]);

  const applyHex = (raw: string) => {
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      onChange(normalized);
      setHexDraft(normalized);
    }
  };

  const pickColor = (hex: string) => {
    const normalized = hex.toUpperCase();
    onChange(normalized);
    setHexDraft(normalized);
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 gap-2 border-slate-200 bg-white px-2 pe-3 ps-2 dark:border-gh-border dark:bg-gh-canvas-inset"
            aria-label="باز کردن انتخابگر رنگ"
          >
            <span
              className="h-6 w-6 shrink-0 rounded-md border border-slate-200 shadow-inner dark:border-gh-border"
              style={{ backgroundColor: display }}
            />
            <span className="text-sm font-mono tabular-nums" dir="ltr">{display}</span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={8}
          className="w-80 max-w-[calc(100vw-2rem)] border-slate-200 p-0 dark:border-gh-border"
        >
          <div dir="rtl" className="space-y-4 p-4 text-end">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-gh-fg">انتخاب رنگ</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-gh-fg-muted">
                از پالت انتخاب کنید یا رنگ دلخواه را تنظیم کنید.
              </p>
            </div>

            <div
              className="h-14 w-full rounded-xl border border-slate-200 shadow-inner dark:border-gh-border"
              style={{ backgroundColor: display }}
            />

            <div className="space-y-2">
              <Label className="text-xs text-slate-500 dark:text-gh-fg-muted">انتخابگر رنگ</Label>
              <label
                className="relative flex h-12 w-full cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/80 dark:border-gh-border dark:bg-gh-canvas-subtle/40"
              >
                <input
                  id={inputId}
                  type="color"
                  value={display}
                  onChange={(e) => pickColor(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-1"
                />
              </label>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-slate-500 dark:text-gh-fg-muted">رنگ‌های پیشنهادی</Label>
              <div className="grid grid-cols-6 gap-2">
                {presets.map((preset) => {
                  const selected = display === preset.toUpperCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      title={preset}
                      onClick={() => pickColor(preset)}
                      className={cn(
                        "relative aspect-square rounded-lg border-2 border-white shadow-sm ring-1 ring-slate-200 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-gh-canvas-subtle dark:ring-gh-border",
                        selected && "ring-2 ring-primary-600 ring-offset-2 dark:ring-primary-400 dark:ring-offset-gh-canvas",
                      )}
                      style={{ backgroundColor: preset }}
                    >
                      {selected && (
                        <Check className="absolute inset-0 m-auto h-3.5 w-3.5 text-white drop-shadow" strokeWidth={3} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${inputId}-hex`} className="text-xs text-slate-500 dark:text-gh-fg-muted">
                کد HEX
              </Label>
              <Input
                id={`${inputId}-hex`}
                dir="ltr"
                value={hexDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setHexDraft(next.startsWith("#") ? next.toUpperCase() : next);
                  const normalized = normalizeHexColor(next);
                  if (normalized) onChange(normalized);
                }}
                onBlur={() => {
                  const normalized = normalizeHexColor(hexDraft);
                  if (normalized) {
                    onChange(normalized);
                    setHexDraft(normalized);
                  } else {
                    setHexDraft(display);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyHex(hexDraft);
                  }
                }}
                className="font-mono text-sm uppercase tracking-wide"
                placeholder="#534AB7"
                spellCheck={false}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function ColorPickerField({
  label,
  description,
  value,
  onChange,
  presets,
  className,
}: {
  label: string;
  description?: string;
  value: string;
  onChange: (color: string) => void;
  presets?: string[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div>
        <Label>{label}</Label>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-gh-fg-muted">{description}</p>
        )}
      </div>
      <ColorPicker value={value} onChange={onChange} presets={presets} />
    </div>
  );
}
