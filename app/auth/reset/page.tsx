import { redirect } from "next/navigation";

/** Old address of the password page, kept for links in old emails. */
export default function ResetPage() {
  redirect("/auth");
}
