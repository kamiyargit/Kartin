const DEFAULT_BASE = "#534AB7";

type Rgb = [number, number, number];

export function parseHexColor(hex: string): Rgb | null {
  const normalized = hex.trim();
  const match = /^#?([0-9a-fA-F]{6})$/.exec(normalized.startsWith("#") ? normalized : `#${normalized}`);
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

function mix(a: Rgb, b: Rgb, weightB: number): Rgb {
  const w = Math.max(0, Math.min(1, weightB));
  return [
    a[0] * (1 - w) + b[0] * w,
    a[1] * (1 - w) + b[1] * w,
    a[2] * (1 - w) + b[2] * w,
  ];
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

export type PrimaryPalette = {
  50: string;
  100: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
};

export function primaryPaletteFromThemeColor(themeColor: string): PrimaryPalette {
  const base = parseHexColor(themeColor) ?? parseHexColor(DEFAULT_BASE)!;
  return {
    50: toHex(mix(base, WHITE, 0.93)),
    100: toHex(mix(base, WHITE, 0.86)),
    400: toHex(mix(base, WHITE, 0.45)),
    500: toHex(mix(base, WHITE, 0.22)),
    600: toHex(base),
    700: toHex(mix(base, BLACK, 0.14)),
    800: toHex(mix(base, BLACK, 0.32)),
    900: toHex(mix(base, BLACK, 0.48)),
    950: toHex(mix(base, BLACK, 0.62)),
  };
}

export function primaryCssVariables(themeColor: string): Record<string, string> {
  const palette = primaryPaletteFromThemeColor(themeColor);
  return {
    "--primary-50": palette[50],
    "--primary-100": palette[100],
    "--primary-400": palette[400],
    "--primary-500": palette[500],
    "--primary-600": palette[600],
    "--primary-700": palette[700],
    "--primary-800": palette[800],
    "--primary-900": palette[900],
    "--primary-950": palette[950],
  };
}

export function primaryCssBlock(themeColor: string): string {
  const vars = primaryCssVariables(themeColor);
  const body = Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join(" ");
  return `:root { ${body} }`;
}

export function applyBrandThemeToDocument(themeColor: string): void {
  if (typeof document === "undefined") return;
  const vars = primaryCssVariables(themeColor);
  const root = document.documentElement;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  const isDark = root.classList.contains("dark");
  const color = isDark ? vars["--primary-900"] : vars["--primary-600"];
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", color);
  }
}
