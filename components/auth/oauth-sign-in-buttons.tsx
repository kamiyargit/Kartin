"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { oauthProvidersEnabledClient } from "@/lib/deployment-client";

export function OAuthSignInButtons({ callbackUrl }: { callbackUrl: string }) {
  const enabled = oauthProvidersEnabledClient();
  if (!enabled.google && !enabled.github && !enabled.linkedin) return null;

  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-slate-500 dark:text-gh-fg-muted">یا ورود با</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
        {enabled.google ? (
          <Button
            type="button"
            variant="outline"
            className="w-full sm:flex-1"
            onClick={() => signIn("google", { callbackUrl })}
          >
            Google
          </Button>
        ) : null}
        {enabled.github ? (
          <Button
            type="button"
            variant="outline"
            className="w-full sm:flex-1"
            onClick={() => signIn("github", { callbackUrl })}
          >
            GitHub
          </Button>
        ) : null}
        {enabled.linkedin ? (
          <Button
            type="button"
            variant="outline"
            className="w-full sm:flex-1"
            onClick={() => signIn("linkedin", { callbackUrl })}
          >
            LinkedIn
          </Button>
        ) : null}
      </div>
    </div>
  );
}