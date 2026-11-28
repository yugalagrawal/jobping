import { redirect } from "next/navigation";

// One passwordless flow handles both new and returning users.
export default function Signup() {
  redirect("/login");
}
