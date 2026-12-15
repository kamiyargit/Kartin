import { readFile } from "fs/promises";
import { jsonError } from "@/lib/auth-helpers";
import { isSafeBrandingFileName, resolveBrandingPath } from "@/lib/branding-assets";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileName: string }> },
) {
  try {
    const { fileName } = await params;
    if (!isSafeBrandingFileName(fileName)) {
      throw new Error("NOT_FOUND");
    }

    const filePath = resolveBrandingPath(fileName);
    const buffer = await readFile(filePath);
    const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";

    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
