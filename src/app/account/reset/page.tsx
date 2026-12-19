import { redirect } from "next/navigation";

// Old emailed reset links pointed here. Resets now use a 6-digit code.
export default function ResetPage() {
  redirect("/account/forgot");
}
