import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type OAuthAccountInput = {
  type: string;
  provider: string;
  providerAccountId: string;
  access_token?: string | null;
  refresh_token?: string | null;
  expires_at?: number | null;
  token_type?: string | null;
  scope?: string | null;
  id_token?: string | null;
};

function usernameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "user";
  const cleaned = local.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 28);
  return cleaned.length >= 3 ? cleaned : `user${Date.now().toString(36)}`;
}

async function uniqueUsername(base: string): Promise<string> {
  let username = base.slice(0, 32);
  let n = 0;
  while (await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
    username = `${base.slice(0, 24)}${n += 1}`.slice(0, 32);
  }
  return username;
}

export async function resolveOAuthUser(input: {
  email: string;
  name?: string | null;
  image?: string | null;
  account: OAuthAccountInput;
}): Promise<User | null> {
  const email = input.email.trim().toLowerCase();
  if (!email) return null;

  const linked = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: input.account.provider,
        providerAccountId: input.account.providerAccountId,
      },
    },
    include: { user: true },
  });
  if (linked?.user.isActive) return linked.user;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (!existing.isActive) return null;
    await prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: input.account.provider,
          providerAccountId: input.account.providerAccountId,
        },
      },
      update: {
        userId: existing.id,
        access_token: input.account.access_token ?? undefined,
        refresh_token: input.account.refresh_token ?? undefined,
        expires_at: input.account.expires_at ?? undefined,
        token_type: input.account.token_type ?? undefined,
        scope: input.account.scope ?? undefined,
        id_token: input.account.id_token ?? undefined,
      },
      create: {
        userId: existing.id,
        type: input.account.type,
        provider: input.account.provider,
        providerAccountId: input.account.providerAccountId,
        access_token: input.account.access_token,
        refresh_token: input.account.refresh_token,
        expires_at: input.account.expires_at,
        token_type: input.account.token_type,
        scope: input.account.scope,
        id_token: input.account.id_token,
      },
    });
    if (input.image && !existing.avatarUrl) {
      await prisma.user.update({ where: { id: existing.id }, data: { avatarUrl: input.image } });
    }
    return existing;
  }

  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
  const username = await uniqueUsername(usernameFromEmail(email));
  const user = await prisma.user.create({
    data: {
      email,
      username,
      passwordHash,
      fullName: input.name?.trim() || email,
      avatarUrl: input.image ?? null,
      role: "USER",
      isActive: true,
    },
  });

  await prisma.account.create({
    data: {
      userId: user.id,
      type: input.account.type,
      provider: input.account.provider,
      providerAccountId: input.account.providerAccountId,
      access_token: input.account.access_token,
      refresh_token: input.account.refresh_token,
      expires_at: input.account.expires_at,
      token_type: input.account.token_type,
      scope: input.account.scope,
      id_token: input.account.id_token,
    },
  });

  const { ensureDefaultModuleAccessForUser } = await import("@/lib/modules/access");
  await ensureDefaultModuleAccessForUser(user.id);

  return user;
}

export function isOAuthProviderEnabled(provider: "google" | "github" | "linkedin"): boolean {
  if (provider === "google") return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  if (provider === "github") return Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
  return Boolean(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET);
}
