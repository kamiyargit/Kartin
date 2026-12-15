import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { getUploadDir } from "@/lib/upload";

const BRANDING_SUBDIR = "branding";

const LOGO_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const ICON_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

export type BrandingKind = "logo" | "icon";

export function getBrandingMaxBytes(): number {
  const mb = Number(process.env.MAX_BRANDING_UPLOAD_MB ?? 2);
  return mb * 1024 * 1024;
}

export function isAllowedBrandingMime(kind: BrandingKind, mime: string): boolean {
  return kind === "logo" ? LOGO_MIMES.has(mime) : ICON_MIMES.has(mime);
}

export function isSafeBrandingFileName(fileName: string): boolean {
  return /^(logo|icon)\.(png|jpe?g|webp|gif|svg)$/i.test(fileName);
}

function brandingDir(): string {
  const uploadDir = getUploadDir();
  const base = path.isAbsolute(uploadDir) ? uploadDir : path.join(process.cwd(), uploadDir);
  return path.join(base, BRANDING_SUBDIR);
}

export function resolveBrandingPath(fileName: string): string {
  if (!isSafeBrandingFileName(fileName)) {
    throw new Error("INVALID_BRANDING_FILE");
  }
  return path.join(brandingDir(), fileName);
}

async function removeOtherVariants(kind: BrandingKind, keepFileName: string) {
  const dir = brandingDir();
  let entries: string[] = [];
  try {
    entries = await readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (name.startsWith(`${kind}.`) && name !== keepFileName) {
      await unlink(path.join(dir, name)).catch(() => {});
    }
  }
}

export async function saveBrandingAsset(
  kind: BrandingKind,
  buffer: Buffer,
  mime: string,
  originalName: string,
): Promise<{ url: string; fileName: string }> {
  const ext =
    EXT_BY_MIME[mime] ?? (path.extname(originalName).toLowerCase() || ".png");
  const fileName = `${kind}${ext}`;
  const dir = brandingDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), buffer);
  await removeOtherVariants(kind, fileName);
  return { url: `/api/branding/${fileName}`, fileName };
}
