import { errorResponse, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    return Response.json({ authenticated: Boolean(user), user });
  } catch (error) {
    return errorResponse(error);
  }
}
