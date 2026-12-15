"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { ImageIcon, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type BrandingKind = "logo" | "icon";

type ImageAssetFieldProps = {
  label: string;
  description?: string;
  value: string;
  onChange: (url: string) => void;
  kind: BrandingKind;
  accept: string;
  onUploaded?: () => void | Promise<void>;
  className?: string;
};

function uploadBranding(
  file: File,
  kind: BrandingKind,
  onProgress: (pct: number) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({ url: data.url as string });
        } else {
          reject(new Error(data.error ?? "خطا در آپلود"));
        }
      } catch {
        reject(new Error("خطا در آپلود"));
      }
    });

    xhr.addEventListener("error", () => reject(new Error("خطا در آپلود")));
    xhr.open("POST", "/api/settings/branding");
    xhr.send(form);
  });
}

export function ImageAssetField({
  label,
  description,
  value,
  onChange,
  kind,
  accept,
  onUploaded,
  className,
}: ImageAssetFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      setUploading(true);
      setError(null);
      setProgress(0);
      try {
        const { url } = await uploadBranding(file, kind, setProgress);
        onChange(url);
        await onUploaded?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : "خطا در آپلود");
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [kind, onChange, onUploaded],
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const previewSrc = value || null;

  return (
    <div className={cn("space-y-2", className)}>
      <div>
        <Label>{label}</Label>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-gh-fg-muted">{description}</p>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "relative overflow-hidden rounded-xl border-2 border-dashed transition",
          dragOver
            ? "border-primary-500 bg-primary-50/50 dark:border-primary-500 dark:bg-primary-950/30"
            : "border-slate-200 bg-slate-50/80 dark:border-gh-border dark:bg-gh-canvas-subtle/40",
          uploading && "pointer-events-none opacity-90",
        )}
      >
        <div className="flex min-h-[10rem] flex-col gap-3 p-4">
          <div
            className={cn(
              "relative mx-auto flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-gh-border dark:bg-gh-canvas",
              kind === "logo" && "h-16 w-full max-w-[8.5rem]",
            )}
          >
            {previewSrc ? (
              <Image
                src={previewSrc}
                alt=""
                fill
                className="object-contain p-1"
                unoptimized
              />
            ) : (
              <ImageIcon className="h-8 w-8 text-slate-300 dark:text-gh-fg-muted" />
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gh-canvas/80">
                <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-col items-stretch gap-2 text-center">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-gh-fg-muted">
              بکشید و رها کنید یا فایل را انتخاب کنید
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept={accept}
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFile(file);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                انتخاب تصویر
              </Button>
              {previewSrc && !uploading && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-slate-500"
                  onClick={() => onChange("")}
                >
                  <X className="h-4 w-4" />
                  حذف
                </Button>
              )}
            </div>
            {value && (
              <p className="max-w-full truncate text-xs text-slate-400 dir-ltr" dir="ltr">
                {value}
              </p>
            )}
          </div>
        </div>

        {uploading && (
          <div className="border-t border-slate-200 px-4 py-2 dark:border-gh-border">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>در حال آپلود…</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-gh-danger">{error}</p>}
    </div>
  );
}
