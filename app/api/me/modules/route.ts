import { requireSession, jsonError } from "@/lib/auth-helpers";
import { getEnabledModulesForUser } from "@/lib/modules/access";
import { ALL_MODULE_KEYS, MODULE_REGISTRY } from "@/lib/modules/registry";

export async function GET() {
  try {
    const session = await requireSession();
    const enabled = await getEnabledModulesForUser(session.user.id);
    return Response.json({
      modules: ALL_MODULE_KEYS.map((key) => ({
        key,
        labelFa: MODULE_REGISTRY[key].labelFa,
        enabled: enabled[key],
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
