import { jsonError } from "@/lib/auth-helpers";
import { getDevEmailLatest } from "@/lib/email";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Not available" }, { status: 404 });
  }
  try {
    return Response.json({ messages: getDevEmailLatest() });
  } catch (error) {
    return jsonError(error);
  }
}