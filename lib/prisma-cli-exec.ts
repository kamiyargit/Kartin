import { execSync } from "child_process";
import path from "path";

/** Run the project-local Prisma CLI (avoids `npx` resolving a wrong global/parent package). */
export function execPrismaCli(
  args: string,
  options: { env?: Record<string, string>; stdio?: "pipe" | "inherit" } = {},
): Buffer | string {
  const cwd = process.cwd();
  const prismaEntry = path.join(cwd, "node_modules", "prisma", "build", "index.js");
  return execSync(`node "${prismaEntry}" ${args}`, {
    cwd,
    env: { ...process.env, ...options.env },
    stdio: options.stdio ?? "pipe",
  });
}