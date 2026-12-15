import { AppModuleKey } from "@prisma/client";
import { z } from "zod";

export const patchUserModulesSchema = z.object({
  modules: z.array(
    z.object({
      moduleKey: z.nativeEnum(AppModuleKey),
      enabled: z.boolean(),
    }),
  ),
});
