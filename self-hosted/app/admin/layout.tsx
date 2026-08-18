import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map(({ name, value }) => `${name}=${encodeURIComponent(value)}`).join("; ");
  const user = await getSessionUser(new Request("http://server.local/admin", { headers: { cookie: cookieHeader } }));
  if (!user) redirect("/auth?next=%2Fadmin");
  if (user.role !== "admin") redirect("/");
  return children;
}
