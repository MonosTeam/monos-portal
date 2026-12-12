import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data";
import { consultSlugForEmail } from "@/lib/consult/server";

export default async function Home() {
  const { user, profile } = await requireUser();
  if (profile?.role === "admin") redirect("/admin");
  const consult = await consultSlugForEmail(user.email);
  redirect(consult ? `/consult/${consult}` : "/dashboard");
}
