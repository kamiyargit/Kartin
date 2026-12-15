import { pickDefaultColor } from "@/lib/cost-type-colors";
import { normalizeHexColor } from "@/lib/hex-color";

/** Default Kanban column accent colors (hex). */
export const DEFAULT_COLUMN_COLORS: Record<string, string> = {
  todo: "#64748B",
  in_progress: "#2563EB",
  review: "#D97706",
  done: "#16A34A",
};

export function defaultColumnColor(columnKey: string, index: number): string {
  const known = DEFAULT_COLUMN_COLORS[columnKey];
  if (known) return known.toUpperCase();
  return pickDefaultColor(index).toUpperCase();
}

export function normalizeColumnColors(
  input: unknown,
  columns: string[],
): Record<string, string> {
  const raw =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  const result: Record<string, string> = {};
  columns.forEach((key, index) => {
    const candidate = raw[key];
    if (typeof candidate === "string") {
      const normalized = normalizeHexColor(candidate);
      if (normalized) {
        result[key] = normalized;
        return;
      }
    }
    result[key] = defaultColumnColor(key, index);
  });
  return result;
}
