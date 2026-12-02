import { redirect } from "next/navigation";

// The management of the mail accounts is in the admin (#1387).
export default function AccountsSettingsPage() {
  redirect("/admin/accounts");
}
