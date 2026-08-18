import { assertSameOrigin, clearedSessionCookie, destroySession, errorResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await destroySession(request);
    const response = Response.json({ ok: true });
    response.headers.append("Set-Cookie", clearedSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
