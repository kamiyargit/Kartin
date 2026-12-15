"use client";

import { useEffect } from "react";
import { useAppSettings } from "@/components/app-settings-provider";
import { applyBrandThemeToDocument } from "@/lib/brand-theme";
import { useTheme } from "@/components/theme-provider";

export function AppBrandTheme() {
  const { themeColor } = useAppSettings();
  const { theme, mounted } = useTheme();

  useEffect(() => {
    if (!themeColor) return;
    applyBrandThemeToDocument(themeColor);
  }, [themeColor, theme, mounted]);

  return null;
}
