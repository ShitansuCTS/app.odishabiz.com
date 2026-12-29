import { NextResponse } from "next/server";
import { authCookieOptions } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "You have been signed out." });
  response.cookies.set("token", "", authCookieOptions(0));
  return response;
}
