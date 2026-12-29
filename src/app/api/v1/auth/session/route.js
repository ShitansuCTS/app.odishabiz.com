import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/auth";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const session = verifyAuthToken(token);

  if (!session) {
    const response = NextResponse.json(
      { success: false, authenticated: false, message: "Please sign in." },
      { status: 401 }
    );
    if (token) response.cookies.delete("token");
    return response;
  }

  return NextResponse.json({ success: true, authenticated: true, user: session });
}
