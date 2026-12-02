import { redirect } from "next/navigation";
import { defaultHomePathForRoles } from "@/core/auth/domain";
import { getSessionUser } from "@/core/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  redirect(defaultHomePathForRoles(user.roles));
}
