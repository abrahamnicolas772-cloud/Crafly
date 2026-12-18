import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "@/lib/constants";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return Response.json({ error: "Sign in required." }, { status: 401 });
  try {
    const response = await fetch(`${API_URL}/v1/uploads/render-export`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: await request.text(), cache: "no-store",
    });
    return new Response(response.body, { status: response.status, headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "private, no-store",
    } });
  } catch { return Response.json({ error: "Export unavailable." }, { status: 502 }); }
}
