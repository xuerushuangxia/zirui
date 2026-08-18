import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CommunityClient from "./community-client";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map(({ name, value }) => `${name}=${encodeURIComponent(value)}`).join("; ");
  const user = await getSessionUser(new Request("http://server.local/", { headers: { cookie: cookieHeader } }));
  if (!user) redirect("/auth?next=%2F");
  return <CommunityClient />;
}
