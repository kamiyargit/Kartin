import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import LinkedIn from "next-auth/providers/linkedin";
import { toSessionUser, verifyUserCredentials } from "@/lib/credentials-auth";
import { verifyTwoFactorTicket } from "@/lib/two-factor-tokens";
import { isOAuthProviderEnabled } from "@/lib/oauth-account";
import type { Provider } from "next-auth/providers";

export function buildAuthProviders(): Provider[] {
  const providers: Provider[] = [
    Credentials({
      name: "credentials",
      credentials: {
        login: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" },
        twoFactorTicket: { label: "2FA Ticket", type: "text" },
        setupLoginToken: { label: "Setup Login Token", type: "text" },
      },
      async authorize(credentials) {
        const setupLoginToken = credentials?.setupLoginToken as string | undefined;
        if (setupLoginToken) {
          const { authenticateSetupLoginUser } = await import("@/lib/installation/setup-login-token");
          const user = await authenticateSetupLoginUser(setupLoginToken);
          if (!user) return null;
          return toSessionUser({
            id: user.id,
            name: user.fullName,
            email: user.email,
            role: user.role,
            username: user.username,
            avatarUrl: user.avatarUrl,
            twoFactorEnabled: user.twoFactorEnabled,
            twoFactorSecret: user.twoFactorSecret,
          });
        }

        const login = credentials?.login as string | undefined;
        const password = credentials?.password as string | undefined;
        const twoFactorTicket = credentials?.twoFactorTicket as string | undefined;
        if (!login || !password) return null;

        const user = await verifyUserCredentials(login, password);
        if (!user) return null;

        if (user.twoFactorEnabled && user.twoFactorSecret) {
          if (!twoFactorTicket) return null;
          const ticket = verifyTwoFactorTicket(twoFactorTicket);
          if (!ticket || ticket.sub !== user.id) return null;
        }

        return toSessionUser(user);
      },
    }),
  ];

  if (isOAuthProviderEnabled("google")) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID!,
        clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }
  if (isOAuthProviderEnabled("github")) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID!,
        clientSecret: process.env.AUTH_GITHUB_SECRET!,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }
  if (isOAuthProviderEnabled("linkedin")) {
    providers.push(
      LinkedIn({
        clientId: process.env.AUTH_LINKEDIN_ID!,
        clientSecret: process.env.AUTH_LINKEDIN_SECRET!,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }

  return providers;
}