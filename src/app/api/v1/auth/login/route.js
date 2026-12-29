import User from "@/models/UserModel";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import { authCookieOptions } from "@/lib/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ONE_DAY = 24 * 60 * 60;
const THIRTY_DAYS = 30 * ONE_DAY;

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Please enter your email and password." },
      { status: 400 }
    );
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const remember = body?.remember === true;

  if (!email || !password) {
    return NextResponse.json(
      { success: false, message: "Email and password are required." },
      { status: 400 }
    );
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { success: false, message: "Enter a valid email address." },
      { status: 400 }
    );
  }
  if (password.length > 1024) {
    return NextResponse.json(
      { success: false, message: "Email or password is incorrect." },
      { status: 401 }
    );
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("Login API is missing JWT_SECRET.");
    return NextResponse.json(
      { success: false, message: "Sign in is temporarily unavailable." },
      { status: 500 }
    );
  }

  try {
    await connectDB();
    const user = await User.findOne({ email }).select("_id name email password role");
    const passwordMatches = user?.password
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!user || !passwordMatches || !["admin", "user"].includes(user.role)) {
      return NextResponse.json(
        { success: false, message: "Email or password is incorrect." },
        { status: 401 }
      );
    }

    const maxAge = remember ? THIRTY_DAYS : ONE_DAY;
    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      secret,
      { expiresIn: remember ? "30d" : "1d" }
    );

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
    response.cookies.set("token", token, authCookieOptions(maxAge));
    return response;
  } catch (error) {
    console.error("Login API failed:", error?.message || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
