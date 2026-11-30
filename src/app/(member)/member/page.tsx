import { redirect } from "next/navigation";
import { requireMember } from "@/server/permissions";

export default async function MemberIndex() {
  const user = await requireMember().catch(() => null);
  if (!user) redirect("/login?next=/member");
  redirect(user.role === "admin" ? "/admin" : "/member/dashboard");
}
