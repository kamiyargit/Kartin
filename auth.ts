import NextAuth from "next-auth";
import { buildAuthProviders } from "@/lib/auth-providers";
import { toSessionUser } from "@/lib/credentials-auth";
import { resolveOAuthUser } from "@/lib/oauth-account";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: buildAuthProviders(),
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account || account.provider === "credentials") return true;
      const email = user.email ?? (profile as { email?: string } | undefined)?.email;
      if (!email) return false;

      const resolved = await resolveOAuthUser({
        email,
        name: user.name,
        image: user.image,
        account: {
          type: account.type,
          provider: account.provider,
          providerAccountId: account.providerAccountId,
          access_token: account.access_token,
          refresh_token: account.refresh_token,
          expires_at: account.expires_at,
          token_type: account.token_type,
          scope: account.scope,
          id_token: account.id_token,
        },
      });
      if (!resolved) return false;

      const sessionUser = toSessionUser({
        id: resolved.id,
        name: resolved.fullName,
        email: resolved.email,
        role: resolved.role,
        username: resolved.username,
        avatarUrl: resolved.avatarUrl,
        twoFactorEnabled: resolved.twoFactorEnabled,
        twoFactorSecret: resolved.twoFactorSecret,
      });
      Object.assign(user, sessionUser);
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = (user as { role: string }).role;
        token.username = (user as { username: string }).username;
        token.avatarUrl = (user as { avatarUrl: string | null }).avatarUrl;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.username = token.username as string;
        session.user.avatarUrl = token.avatarUrl as string | null;
      }
      return session;
    },
  },
});