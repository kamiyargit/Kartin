import { requireAdmin, jsonError } from "@/lib/auth-helpers";
import { updateAppSettings } from "@/lib/app-settings";
import {
  BrandingKind,
  getBrandingMaxBytes,
  isAllowedBrandingMime,
  saveBrandingAsset,
} from "@/lib/branding-assets";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const kind = form.get("kind") as BrandingKind | null;

    if (!file) {
      return Response.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
    }
    if (kind !== "logo" && kind !== "icon") {
      return Response.json({ error: "نوع تصویر نامعتبر است." }, { status: 400 });
    }
    if (!isAllowedBrandingMime(kind, file.type)) {
      return Response.json({ error: "فرمت تصویر مجاز نیست." }, { status: 400 });
    }
    if (file.size > getBrandingMaxBytes()) {
      return Response.json({ error: "حجم تصویر بیش از حد مجاز است (حداکثر ۲ مگابایت)." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { url } = await saveBrandingAsset(kind, buffer, file.type, file.name);

    const settings = await updateAppSettings(
      kind === "logo" ? { logoUrl: url } : { iconUrl: url },
    );

    return Response.json({ url, settings });
  } catch (error) {
    return jsonError(error);
  }
}
