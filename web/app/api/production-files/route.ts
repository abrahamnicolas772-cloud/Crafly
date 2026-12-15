import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "@/lib/constants";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return Response.json({ error: "Sign in to export files." }, { status: 401 });
  try {
    const form = await request.formData();
    const response = await fetch(`${API_URL}/v1/uploads/production/chunk`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, cache: "no-store" });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return Response.json({ error: "Production storage unavailable." }, { status: 502 });
  }
}
