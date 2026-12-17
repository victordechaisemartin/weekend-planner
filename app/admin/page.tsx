import { redirect } from "next/navigation";
import { ADMIN_HOME } from "@/lib/routes";

export default function AdminPage() {
  redirect(ADMIN_HOME);
}
