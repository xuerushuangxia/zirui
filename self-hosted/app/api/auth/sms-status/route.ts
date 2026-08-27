export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ enabled: process.env.SMS_VERIFICATION_REQUIRED === "true" });
}
