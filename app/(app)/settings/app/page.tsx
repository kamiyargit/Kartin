import { auth } from "@/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import AppSettingsPanel from "./app-settings-panel";

export default async function AppSettingsPage() {
  const session = await auth();
  if (!isAdminRole(session?.user?.role ?? "")) {
    redirect("/settings/security");
  }

  return <AppSettingsPanel />;
}
