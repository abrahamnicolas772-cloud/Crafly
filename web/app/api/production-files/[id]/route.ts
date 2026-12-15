import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "@/lib/constants";

export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token || !/^[0-9a-f-]{36}$/i.test(params.id)) return new Response(null, { status: 401 });
  try {
    const response = await fetch(`${API_URL}/v1/uploads/production/${params.id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!response.ok) return new Response(null, { status: response.status });
    return new Response(response.body, { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 502 }); }
}
