export async function checkStudyAccess(req: Request) {
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    return new Response(null, { status: 401 });
  const host = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
  const session = await fetch(host + "/gamification/stats", {
    headers: { authorization },
    cache: "no-store",
    redirect: "error",
  }).catch(() => null);
  if (!session?.ok)
    return new Response(null, { status: session?.status === 401 ? 401 : 503 });
  return null;
}
